// /reading: the shelf has one spine per subject. Opening a subject adds a spine for each of its
// papers and article groups, built from that subject's panel, and picking one narrows the panel to
// it. Without this script every panel is visible and the subject spines are plain links to them
// (see the <noscript> rule in the page), so nothing here is required to read the page.
(function () {
    'use strict';
    var root = document.querySelector('[data-shelf]');
    if (!root) return;

    var SHOWN = 5;
    var all = function (el, sel) { return Array.prototype.slice.call(el.querySelectorAll(sel)); };
    var shelf = root.querySelector('.shelf');
    var papersBox = root.querySelector('.papers');
    var topics = all(shelf, '.spine--topic');
    var panels = all(root, '.paper');
    var openIndex = -1;
    var folding = null;

    function still() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

    function stopPanelAnimation() {
        if (folding) folding.cancel();
        folding = null;
        papersBox.style.overflow = '';
    }

    function grow(from) {
        if (still() || !papersBox.animate) return;
        stopPanelAnimation();
        papersBox.style.overflow = 'hidden';
        folding = papersBox.animate(
            [{ height: from + 'px' }, { height: papersBox.offsetHeight + 'px' }],
            { duration: 450, easing: 'ease' });
        folding.onfinish = stopPanelAnimation;
    }

    // Show one paper or group (id), or everything with long groups capped (null).
    function filter(panel, id) {
        panel.classList.toggle('is-filtered', !!id);
        all(panel, '[data-group]').forEach(function (section) {
            section.hidden = !!id && section.getAttribute('data-group') !== id;
            var old = section.querySelector('.articles__more');
            if (old) old.remove();
            var items = all(section, '.articles__list li');
            items.forEach(function (li, k) { li.hidden = !id && k >= SHOWN; });
            if (!id && items.length > SHOWN) {
                var more = document.createElement('button');
                more.type = 'button';
                more.className = 'articles__more';
                more.textContent = 'show all ' + items.length;
                more.addEventListener('click', function () {
                    items.forEach(function (li) { li.hidden = false; });
                    items[SHOWN].querySelector('a').focus();
                    more.remove();
                });
                section.appendChild(more);
            }
        });
        var articles = panel.querySelector('.articles');
        if (articles) articles.hidden = all(articles, '[data-group]').every(function (s) { return s.hidden; });
    }

    // Collapsed and natural size of each book, measured before any of them starts moving.
    function frames(book) {
        var w = book.offsetWidth + 'px';
        return [
            { width: '0px', flexBasis: '0px', opacity: 0, marginLeft: '-3px', marginRight: '0px' },
            { width: w, flexBasis: w, opacity: 1, marginLeft: '0px', marginRight: '0px' }
        ];
    }

    function closeBooks(animate) {
        if (openIndex < 0) return;
        var topic = topics[openIndex];
        openIndex = -1;
        topic.setAttribute('aria-expanded', 'false');
        var books = all(topic.parentNode, '.spine--group:not(.is-closing)');
        books.forEach(function (b) { b.removeAttribute('aria-current'); });
        if (!animate || still() || !shelf.animate) {
            books.forEach(function (b) { b.remove(); });
            return;
        }
        var measured = books.map(frames);
        books.forEach(function (b, k) {
            b.classList.add('is-closing');
            b.tabIndex = -1;
            b.animate(measured[k].slice().reverse(),
                { duration: 300, delay: (books.length - 1 - k) * 40, easing: 'ease', fill: 'forwards' })
                .onfinish = function () { b.remove(); };
        });
    }

    function makeBook(i, section) {
        var id = section.getAttribute('data-group');
        var paper = section.hasAttribute('data-paper');
        var book = document.createElement('button');
        book.type = 'button';
        book.className = 'spine spine--group ' + (paper ? 'spine--paper ' : '') + 'c' + i;
        book.setAttribute('data-topic', i);
        var label = document.createElement('span');
        label.className = 'spine__label';
        label.textContent = section.getAttribute('data-label');
        book.appendChild(label);
        book.title = label.textContent;
        if (!paper) {
            var count = document.createElement('b');
            count.className = 'spine__count';
            count.textContent = section.getAttribute('data-count');
            book.appendChild(count);
        }
        book.addEventListener('click', function () {
            var from = papersBox.offsetHeight;
            stopPanelAnimation();
            all(topics[i].parentNode, '.spine--group').forEach(function (other) {
                if (other === book) other.setAttribute('aria-current', 'true');
                else other.removeAttribute('aria-current');
            });
            filter(panels[i], id);
            grow(from);
        });
        book.addEventListener('keydown', arrows);
        return book;
    }

    function open(i, animate) {
        var from = papersBox.offsetHeight;
        stopPanelAnimation();
        if (openIndex === i) {
            all(topics[i].parentNode, '.spine--group').forEach(function (b) { b.removeAttribute('aria-current'); });
            filter(panels[i], null);
            return;
        }
        closeBooks(animate);
        openIndex = i;
        var group = topics[i].parentNode;
        all(group, '.spine--group').forEach(function (b) { b.remove(); });
        topics[i].setAttribute('aria-expanded', 'true');
        panels.forEach(function (p, j) { p.classList.toggle('is-current', j === i); });
        filter(panels[i], null);
        var books = all(panels[i], '[data-group]').map(function (s) { return group.appendChild(makeBook(i, s)); });
        if (!animate) return;
        if (!still() && shelf.animate) {
            var measured = books.map(frames);
            books.forEach(function (b, k) {
                b.animate(measured[k], { duration: 350, delay: k * 60, easing: 'ease', fill: 'backwards' });
            });
        }
        grow(from);
    }

    function close() {
        var height = papersBox.offsetHeight;
        stopPanelAnimation();
        closeBooks(true);
        var done = function () {
            stopPanelAnimation();
            panels.forEach(function (p) { p.classList.remove('is-current'); });
        };
        if (still() || !papersBox.animate) { done(); return; }
        papersBox.style.overflow = 'hidden';
        folding = papersBox.animate([{ height: height + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
            { duration: 400, easing: 'ease', fill: 'forwards' });
        folding.onfinish = done;
    }

    // Left and right walk the books on the shelf, opening or picking each one.
    function arrows(e) {
        var step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        var books = all(shelf, '.spine:not(.is-closing)');
        var next = books[books.indexOf(e.currentTarget) + step];
        if (!next) return;
        e.preventDefault();
        next.focus();
        if (next.classList.contains('spine--topic')) open(+next.getAttribute('data-topic'), true);
        else next.click();
    }

    topics.forEach(function (topic, i) {
        topic.addEventListener('click', function (e) {
            e.preventDefault();
            if (openIndex === i) close();
            else open(i, true);
        });
        topic.addEventListener('keydown', arrows);
    });

    function light(i) {
        shelf.classList.toggle('lit', i !== null);
        all(shelf, '.spine').forEach(function (s) { s.classList.toggle('is-lit', s.getAttribute('data-topic') === i); });
    }

    all(root, '.stop').forEach(function (stop) {
        var i = stop.getAttribute('data-stop');
        stop.addEventListener('pointerenter', function () { light(i); });
        stop.addEventListener('focus', function () { light(i); });
        stop.addEventListener('pointerleave', function () { light(null); });
        stop.addEventListener('blur', function () { light(null); });
        stop.addEventListener('click', function () { open(+i, true); });
    });

    // A link like /reading#paper-3 opens that subject; otherwise the first one is open.
    var m = /^#paper-(\d+)$/.exec(window.location.hash);
    panels.forEach(function (p) { p.classList.remove('is-current'); });
    open(m && +m[1] < topics.length ? +m[1] : 0, false);
})();
