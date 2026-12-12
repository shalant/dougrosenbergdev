// Contact form input checks, kept free of Cloudflare imports so node --test can run them.
// MESSAGE_MAX must match the textarea's maxlength in components/ContactForm.astro.

export const NAME_MAX = 200;
export const EMAIL_MAX = 200;
export const MESSAGE_MAX = 4000;

// Rejects the characters that turn one address into several or into a display-name
// payload (, ; < > "), on top of the usual one-@-and-a-dot shape.
export function isValidEmail(email) {
	return /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email);
}

// Returns an error message, or null when the three fields are acceptable.
// Fields arrive from request.json(), so they can be any JSON type; calling
// .length or .replace on a number or object would throw and return a 500.
export function validateContactFields({ name, email, message }) {
	if ([name, email, message].some((v) => typeof v !== "string")) {
		return "Name, email, and message must be text.";
	}
	if (!name.trim() || !email.trim() || !message.trim()) {
		return "Name, email, and message are required.";
	}
	if (!isValidEmail(email)) {
		return "Enter a valid email address.";
	}
	if (name.length > NAME_MAX || email.length > EMAIL_MAX || message.length > MESSAGE_MAX) {
		return "One of the fields is too long.";
	}
	return null;
}
