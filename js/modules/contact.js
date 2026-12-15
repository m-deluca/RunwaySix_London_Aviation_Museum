const local = ["localhost", "127.0.0.1"].includes(location.hostname);
const endpoint = "http://127.0.0.1:8000/api/contact";
const testSiteKey = "1x00000000000000000000AA";

function emptyForm() {
    return { name: "", email: "", subject: "", message: "", honeypot: "" };
}

export function form() {
    Vue.createApp({
        data() {
            return {
                formData: emptyForm(),
                responseMessage: "",
                errors: {},
                token: "",
                verificationError: "",
                sending: false,
                submitted: false
            };
        },
        mounted() {
            if (!local) {
                this.verificationError = "The contact form is temporarily unavailable.";
                return;
            }

            const failed = () => {
                this.token = "";
                this.verificationError = "Verification unavailable. Please reload the page and try again.";
            };
            const script = document.createElement("script");
            script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
            script.onerror = failed;
            script.onload = () => {
                this.widget = window.turnstile.render(this.$refs.verification, {
                    sitekey: testSiteKey,
                    action: "contact",
                    size: "flexible",
                    callback: token => {
                        this.token = token;
                        this.verificationError = "";
                    },
                    "expired-callback": () => { this.token = ""; },
                    "error-callback": failed
                });
            };
            document.head.appendChild(script);
        },
        methods: {
            async submitForm() {
                if (!local || !this.token || this.sending) return;
                this.sending = true;
                this.submitted = false;
                this.responseMessage = "";
                this.errors = {};
                const payload = { ...this.formData, turnstile: this.token };
                try {
                    const response = await fetch(endpoint, {
                        method: "POST",
                        headers: { "Content-Type": "application/json", Accept: "application/json" },
                        body: JSON.stringify(payload)
                    });
                    if (response.status === 429) {
                        this.errors.general = "Too many attempts. Please wait before trying again.";
                        return;
                    }
                    const result = await response.json();
                    if (response.status === 422 && result.errors) {
                        for (const [field, messages] of Object.entries(result.errors)) {
                            this.errors[field] = messages[0];
                        }
                    } else if (response.ok && result.sent === true) {
                        this.responseMessage = "Thank you. Your message was accepted for sending.";
                        this.formData = emptyForm();
                        this.submitted = true;
                    } else {
                        this.errors.general = "We couldn't send your message. Please try again later.";
                    }
                } catch {
                    this.errors.general = "We couldn't confirm submission. Please try again later.";
                } finally {
                    this.sending = false;
                    this.token = "";
                    window.turnstile.reset(this.widget);
                }
            }
        }
    }).mount("#contact-app");
}
