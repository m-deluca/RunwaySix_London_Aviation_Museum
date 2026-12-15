// Pending changes stay in the browser until the parent form is saved.
export const PostImage = {
    template: "#post-image-template",
    props: {
        current: String,
        error: String,
        busy: Boolean
    },
    emits: ["change"],
    data() {
        return { preview: "", fileName: "", removed: false, dragging: false };
    },
    computed: {
        source() {
            return this.preview || (!this.removed && this.current);
        }
    },
    beforeUnmount() {
        this.clearPreview();
    },
    methods: {
        clearPreview() {
            if (this.preview) URL.revokeObjectURL(this.preview);
            this.preview = "";
            this.fileName = "";
        },
        select(files) {
            this.dragging = false;
            if (this.busy || !files.length) return;
            const file = files[0];
            let error = "";
            if (files.length !== 1) error = "Choose just one image.";
            else if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                error = "Choose a JPEG, PNG or WebP image.";
            } else if (file.size > 5 * 1024 * 1024) {
                error = "Choose an image of 5 MB or less.";
            }
            // Clearing the picker can empty its live FileList. Validate first.
            this.$refs.input.value = "";
            this.clearPreview();
            this.removed = false;
            if (error) {
                this.$emit("change", { error });
                return;
            }
            this.preview = URL.createObjectURL(file);
            this.fileName = file.name;
            this.$emit("change", { file });
        },
        remove() {
            this.clearPreview();
            this.removed = Boolean(this.current);
            this.$emit("change", { remove: this.removed });
        },
        reset() {
            this.clearPreview();
            this.removed = false;
            this.$emit("change", {});
        }
    }
};
