const $ = (selector) => document.querySelector(selector);
        const $$ = (selector) => Array.from(document.querySelectorAll(selector));

        const state = {
            activeReplyRootId: null,
            activeReplyName: "",
            commentCount: 0,
            commentAvatar: "",
            postImage: "",
            profileAvatar: "",
            fallbackAvatar: avatarDataUri("TG", "#d35d6e", "#f3b562")
        };

        const els = {
            body: document.body,
            themeToggle: $("#themeToggle"),
            postImageInput: $("#postImageInput"),
            avatarInput: $("#avatarInput"),
            commentAvatarInput: $("#commentAvatarInput"),
            captionInput: $("#captionInput"),
            usernameInput: $("#usernameInput"),
            locationInput: $("#locationInput"),
            likesInput: $("#likesInput"),
            dateInput: $("#dateInput"),
            ratioInput: $("#ratioInput"),
            mediaFitInput: $("#mediaFitInput"),
            storyRingInput: $("#storyRingInput"),
            arrowsInput: $("#arrowsInput"),
            mockup: $(".mockup"),
            mediaFrame: $("#mediaFrame"),
            postImage: $("#postImage"),
            profileAvatar: $("#profileAvatar"),
            captionOutput: $("#captionOutput"),
            locationOutput: $("#locationOutput"),
            likesOutput: $("#likesOutput"),
            dateOutput: $("#dateOutput"),
            avatarShell: $("#avatarShell"),
            navArrows: $("#navArrows"),
            editorForm: $("#editorForm"),
            commentNameInput: $("#commentNameInput"),
            commentTextInput: $("#commentTextInput"),
            commentList: $("#commentList"),
            replyNotice: $("#replyNotice"),
            replyName: $("#replyName"),
            cancelReply: $("#cancelReply"),
            downloadButton: $("#downloadButton")
        };

        function avatarDataUri(text, start, end) {
            const initials = encodeURIComponent(text.slice(0, 2).toUpperCase());
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${start}"/><stop offset="1" stop-color="${end}"/></linearGradient></defs><rect width="96" height="96" rx="48" fill="url(#g)"/><text x="50%" y="55%" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" font-weight="700" fill="white">${initials}</text></svg>`;
            return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
        }

        function escapeHtml(value) {
            return value.replace(/[&<>"']/g, (char) => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[char]));
        }

        function formatText(value) {
            return escapeHtml(value).replace(/([#@][a-zA-Z0-9_.]+)/g, '<span class="tag">$1</span>');
        }

        function mentionFor(name) {
            return name.replace(/^@/, "").replace(/[^\w.]/g, "");
        }

        function readImage(input, callback) {
            const file = input.files && input.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.addEventListener("load", () => callback(reader.result));
            reader.readAsDataURL(file);
        }

        function syncText() {
            els.captionOutput.innerHTML = formatText(els.captionInput.value);
            els.locationOutput.textContent = els.locationInput.value || "Original Audio";
            els.likesOutput.textContent = els.likesInput.value || "0";
            els.dateOutput.textContent = els.dateInput.value || "";
            $$(".sync-username").forEach((el) => {
                el.textContent = els.usernameInput.value || "username";
            });
        }

        function setAvatar(src) {
            state.profileAvatar = src;
            els.profileAvatar.src = src;
            $$(".avatar-sync").forEach((avatar) => {
                avatar.src = src;
            });
        }

        function setReply(rootId, name) {
            state.activeReplyRootId = rootId;
            state.activeReplyName = name;
            els.replyName.textContent = name;
            els.replyNotice.classList.add("is-visible");
            els.commentTextInput.focus();
        }

        function cancelReply() {
            state.activeReplyRootId = null;
            state.activeReplyName = "";
            els.replyNotice.classList.remove("is-visible");
            els.replyName.textContent = "";
        }

        function createComment({ id, user, text, avatar, rootId }) {
            const item = document.createElement("div");
            item.className = "comment";
            item.id = id;
            item.dataset.rootId = rootId || id;
            item.innerHTML = `
                <img class="comment-avatar" src="${avatar}" alt="">
                <div class="comment-body">
                    <span class="name"></span>
                    <span class="comment-text"></span>
                    <div class="meta">
                        <span>1w</span>
                        <button type="button">Reply</button>
                    </div>
                    <div class="thread" id="thread-${id}" hidden></div>
                </div>
                <button class="icon-button like-button" type="button" aria-label="Like comment" title="Like">
                    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z"></path></svg>
                </button>
            `;
            item.querySelector(".name").textContent = user;
            item.querySelector(".comment-text").innerHTML = formatText(text);
            item.querySelector(".meta button").addEventListener("click", () => setReply(item.dataset.rootId, user));
            item.querySelector(".like-button").addEventListener("click", (event) => {
                event.currentTarget.classList.toggle("is-liked");
            });
            return item;
        }

        function postComment() {
            const text = els.commentTextInput.value.trim();
            if (!text) return;

            state.commentCount += 1;
            const id = `comment-${state.commentCount}`;
            const user = els.commentNameInput.value.trim() || "guest.user";
            const avatar = state.commentAvatar || avatarDataUri(user, "#5764d8", "#24b6a8");
            const isReply = Boolean(state.activeReplyRootId);
            const mention = isReply ? mentionFor(state.activeReplyName) : "";
            const displayText = mention ? `@${mention} ${text}` : text;
            const comment = createComment({
                id,
                user,
                text: displayText,
                avatar,
                rootId: state.activeReplyRootId || id
            });

            if (isReply) {
                const thread = document.getElementById(`thread-${state.activeReplyRootId}`);
                thread.hidden = false;
                thread.appendChild(comment);
                cancelReply();
            } else {
                els.commentList.appendChild(comment);
            }

            els.commentTextInput.value = "";
        }

        [els.captionInput, els.usernameInput, els.locationInput, els.likesInput, els.dateInput].forEach((input) => {
            input.addEventListener("input", syncText);
        });

        els.postImageInput.addEventListener("change", () => {
            readImage(els.postImageInput, (src) => {
                state.postImage = src;
                els.postImage.src = src;
                els.mediaFrame.classList.add("has-image");
            });
        });

        els.avatarInput.addEventListener("change", () => {
            readImage(els.avatarInput, setAvatar);
        });

        els.commentAvatarInput.addEventListener("change", () => {
            readImage(els.commentAvatarInput, (src) => {
                state.commentAvatar = src;
            });
        });

        els.ratioInput.addEventListener("change", () => {
            els.mediaFrame.classList.remove("ratio-square", "ratio-portrait", "ratio-landscape", "ratio-story");
            els.mediaFrame.classList.add(els.ratioInput.value);
        });

        els.mediaFitInput.addEventListener("change", () => {
            els.mediaFrame.classList.remove("media-crop", "media-fit");
            els.mediaFrame.classList.add(els.mediaFitInput.value);
        });

        els.storyRingInput.addEventListener("change", () => {
            els.avatarShell.classList.toggle("has-ring", els.storyRingInput.checked);
        });

        els.arrowsInput.addEventListener("change", () => {
            els.navArrows.classList.toggle("is-visible", els.arrowsInput.checked);
        });

        els.themeToggle.addEventListener("click", () => {
            els.mockup.classList.toggle("theme-dark");
        });

        els.editorForm.addEventListener("submit", (event) => {
            event.preventDefault();
            postComment();
        });

        els.cancelReply.addEventListener("click", cancelReply);

        $$(".like-button").forEach((button) => {
            button.addEventListener("click", (event) => event.currentTarget.classList.toggle("is-liked"));
        });

        $(".bookmark-button").addEventListener("click", (event) => {
            event.currentTarget.classList.toggle("is-liked");
        });

        els.downloadButton.addEventListener("click", downloadPost);

        function loadCanvasImage(src) {
            return new Promise((resolve, reject) => {
                const image = new Image();
                image.onload = () => resolve(image);
                image.onerror = reject;
                image.src = src;
            });
        }

        function drawContain(ctx, image, x, y, width, height) {
            const scale = Math.min(width / image.width, height / image.height);
            const drawWidth = image.width * scale;
            const drawHeight = image.height * scale;
            ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
        }

        function drawCover(ctx, image, x, y, width, height) {
            const scale = Math.max(width / image.width, height / image.height);
            const sourceWidth = width / scale;
            const sourceHeight = height / scale;
            const sourceX = (image.width - sourceWidth) / 2;
            const sourceY = (image.height - sourceHeight) / 2;
            ctx.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
        }

        async function drawAvatar(ctx, src, x, y, size) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
            ctx.clip();
            const image = await loadCanvasImage(src || state.fallbackAvatar);
            ctx.drawImage(image, x, y, size, size);
            ctx.restore();
        }

        function drawIconHeart(ctx, x, y, size, color) {
            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineWidth = Math.max(1.8, size / 12);
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.beginPath();
            ctx.moveTo(x + size / 2, y + size * 0.84);
            ctx.bezierCurveTo(x - size * 0.1, y + size * 0.48, x + size * 0.08, y, x + size * 0.36, y + size * 0.16);
            ctx.bezierCurveTo(x + size * 0.48, y + size * 0.23, x + size * 0.5, y + size * 0.34, x + size / 2, y + size * 0.34);
            ctx.bezierCurveTo(x + size * 0.5, y + size * 0.34, x + size * 0.52, y + size * 0.23, x + size * 0.64, y + size * 0.16);
            ctx.bezierCurveTo(x + size * 0.92, y, x + size * 1.1, y + size * 0.48, x + size / 2, y + size * 0.84);
            ctx.stroke();
            ctx.restore();
        }

        function drawSimpleIcon(ctx, type, x, y, color) {
            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineWidth = 2.5;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.beginPath();
            if (type === "comment") {
                ctx.roundRect(x, y, 25, 21, 8);
                ctx.moveTo(x + 8, y + 21);
                ctx.lineTo(x + 4, y + 28);
            } else if (type === "share") {
                ctx.moveTo(x, y + 7);
                ctx.lineTo(x + 28, y);
                ctx.lineTo(x + 18, y + 28);
                ctx.lineTo(x + 12, y + 16);
                ctx.lineTo(x, y + 7);
            } else if (type === "save") {
                ctx.moveTo(x, y);
                ctx.lineTo(x + 22, y);
                ctx.lineTo(x + 22, y + 30);
                ctx.lineTo(x + 11, y + 23);
                ctx.lineTo(x, y + 30);
                ctx.closePath();
            }
            ctx.stroke();
            ctx.restore();
        }

        function wrapText(ctx, text, x, y, maxWidth, lineHeight, color, weight = "400") {
            const words = text.split(/\s+/).filter(Boolean);
            let line = "";
            let cursorY = y;
            ctx.font = `${weight} 16px Arial, sans-serif`;
            ctx.fillStyle = color;

            words.forEach((word, index) => {
                const test = line ? `${line} ${word}` : word;
                if (ctx.measureText(test).width > maxWidth && line) {
                    ctx.fillText(line, x, cursorY);
                    line = word;
                    cursorY += lineHeight;
                } else {
                    line = test;
                }

                if (index === words.length - 1 && line) {
                    ctx.fillText(line, x, cursorY);
                    cursorY += lineHeight;
                }
            });

            return cursorY;
        }

        function wrapCenteredText(ctx, text, centerX, y, maxWidth, lineHeight, color, weight = "600") {
            const words = text.split(/\s+/).filter(Boolean);
            const lines = [];
            let line = "";
            ctx.font = `${weight} 18px Arial, sans-serif`;

            words.forEach((word) => {
                const test = line ? `${line} ${word}` : word;
                if (ctx.measureText(test).width > maxWidth && line) {
                    lines.push(line);
                    line = word;
                } else {
                    line = test;
                }
            });

            if (line) lines.push(line);

            ctx.save();
            ctx.fillStyle = color;
            ctx.textAlign = "center";
            lines.forEach((textLine, index) => {
                ctx.fillText(textLine, centerX, y + index * lineHeight);
            });
            ctx.restore();
        }

        function drawNameAndText(ctx, name, text, x, y, maxWidth, colors) {
            ctx.font = "700 16px Arial, sans-serif";
            ctx.fillStyle = colors.ink;
            const nameText = `${name} `;
            ctx.fillText(nameText, x, y);
            const nameWidth = ctx.measureText(nameText).width;
            const words = text.split(/\s+/).filter(Boolean);
            let cursorX = x + nameWidth;
            let cursorY = y;
            ctx.font = "400 16px Arial, sans-serif";

            words.forEach((word) => {
                const token = `${word} `;
                const tokenWidth = ctx.measureText(token).width;
                if (cursorX + tokenWidth > x + maxWidth) {
                    cursorX = x;
                    cursorY += 22;
                }
                ctx.fillStyle = /^[#@]/.test(word) ? colors.accent : colors.ink;
                ctx.fillText(token, cursorX, cursorY);
                cursorX += tokenWidth;
            });

            return cursorY + 22;
        }

        function getCanvasComments() {
            const comments = [];
            const caption = els.captionInput.value.trim();
            comments.push({
                name: els.usernameInput.value || "username",
                text: caption,
                avatar: state.profileAvatar,
                meta: "42w",
                reply: false
            });

            els.commentList.querySelectorAll(":scope > .comment").forEach((comment) => {
                comments.push(readCommentForCanvas(comment, false));
                comment.querySelectorAll(":scope .thread > .comment").forEach((reply) => {
                    comments.push(readCommentForCanvas(reply, true));
                });
            });

            return comments;
        }

        function readCommentForCanvas(comment, reply) {
            return {
                name: comment.querySelector(".name")?.textContent || "user",
                text: comment.querySelector(".comment-text")?.textContent || "",
                avatar: comment.querySelector(".comment-avatar")?.src || state.fallbackAvatar,
                meta: "1w  Reply",
                reply
            };
        }

        async function downloadPost() {
            const isDark = els.mockup.classList.contains("theme-dark");
            const colors = isDark
                ? { panel: "#171a20", ink: "#f4f6f8", muted: "#a9b1bd", line: "#2b3039", accent: "#5ab7f4", black: "#040506", placeholder: "#252a33" }
                : { panel: "#ffffff", ink: "#15171c", muted: "#707783", line: "#dfe3ea", accent: "#0f8bdc", black: "#040506", placeholder: "#eef1f5" };

            const ratios = {
                "ratio-square": [1, 1],
                "ratio-portrait": [4, 5],
                "ratio-landscape": [16, 9],
                "ratio-story": [9, 16]
            };
            const [rw, rh] = ratios[els.ratioInput.value] || ratios["ratio-portrait"];
            const sideWidth = 430;
            const mediaWidth = els.ratioInput.value === "ratio-story" ? 430 : 690;
            const mediaHeight = Math.round(mediaWidth * rh / rw);
            const canvasHeight = Math.max(mediaHeight, 650);
            const canvasWidth = mediaWidth + sideWidth;
            const mediaY = Math.round((canvasHeight - mediaHeight) / 2);

            const canvas = document.createElement("canvas");
            const scale = 2;
            canvas.width = canvasWidth * scale;
            canvas.height = canvasHeight * scale;
            const ctx = canvas.getContext("2d");
            ctx.scale(scale, scale);
            ctx.textBaseline = "top";

            ctx.fillStyle = colors.panel;
            ctx.fillRect(0, 0, canvasWidth, canvasHeight);

            ctx.fillStyle = colors.black;
            ctx.fillRect(0, mediaY, mediaWidth, mediaHeight);

            if (state.postImage) {
                const image = await loadCanvasImage(state.postImage);
                if (els.mediaFitInput.value === "media-fit") {
                    drawContain(ctx, image, 0, mediaY, mediaWidth, mediaHeight);
                } else {
                    drawCover(ctx, image, 0, mediaY, mediaWidth, mediaHeight);
                }
            } else {
                ctx.fillStyle = colors.placeholder;
                ctx.fillRect(mediaWidth * 0.18, mediaY + mediaHeight * 0.12, mediaWidth * 0.64, mediaHeight * 0.76);
                wrapCenteredText(
                    ctx,
                    "Upload an image to build a clean Instagram desktop mockup.",
                    mediaWidth / 2,
                    mediaY + mediaHeight * 0.43,
                    mediaWidth * 0.48,
                    26,
                    isDark ? "rgba(255,255,255,0.78)" : "rgba(21,23,28,0.72)"
                );
            }

            const sideX = mediaWidth;
            ctx.fillStyle = colors.panel;
            ctx.fillRect(sideX, 0, sideWidth, canvasHeight);
            ctx.strokeStyle = colors.line;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(sideX + 0.5, 0);
            ctx.lineTo(sideX + 0.5, canvasHeight);
            ctx.moveTo(sideX, 74.5);
            ctx.lineTo(canvasWidth, 74.5);
            ctx.stroke();

            await drawAvatar(ctx, state.profileAvatar, sideX + 16, 16, 42);
            ctx.fillStyle = colors.ink;
            ctx.font = "700 16px Arial, sans-serif";
            ctx.fillText(els.usernameInput.value || "username", sideX + 70, 21);
            ctx.fillStyle = colors.muted;
            ctx.font = "400 13px Arial, sans-serif";
            ctx.fillText(els.locationInput.value || "Original Audio", sideX + 70, 43);
            ctx.fillStyle = colors.ink;
            ctx.font = "700 22px Arial, sans-serif";
            ctx.fillText("...", sideX + sideWidth - 44, 22);

            let y = 100;
            const comments = getCanvasComments().slice(0, 8);
            for (const comment of comments) {
                const indent = comment.reply ? 46 : 0;
                await drawAvatar(ctx, comment.avatar, sideX + 16 + indent, y, 32);
                const textX = sideX + 58 + indent;
                const afterTextY = drawNameAndText(ctx, comment.name, comment.text, textX, y + 1, sideWidth - 96 - indent, colors);
                ctx.fillStyle = colors.muted;
                ctx.font = "600 12px Arial, sans-serif";
                ctx.fillText(comment.meta, textX, afterTextY + 2);
                drawIconHeart(ctx, sideX + sideWidth - 31, y + 3, 17, colors.ink);
                y = afterTextY + 31;
                if (y > canvasHeight - 220) break;
            }

            const composerY = canvasHeight - 58;
            const footerY = composerY - 142;
            ctx.strokeStyle = colors.line;
            ctx.beginPath();
            ctx.moveTo(sideX, footerY + 0.5);
            ctx.lineTo(canvasWidth, footerY + 0.5);
            ctx.stroke();
            drawIconHeart(ctx, sideX + 18, footerY + 20, 28, colors.ink);
            drawSimpleIcon(ctx, "comment", sideX + 66, footerY + 20, colors.ink);
            drawSimpleIcon(ctx, "share", sideX + 111, footerY + 21, colors.ink);
            drawSimpleIcon(ctx, "save", sideX + sideWidth - 48, footerY + 19, colors.ink);
            ctx.fillStyle = colors.ink;
            ctx.font = "700 16px Arial, sans-serif";
            ctx.fillText(`${els.likesInput.value || "0"} likes`, sideX + 18, footerY + 72);
            ctx.fillStyle = colors.muted;
            ctx.font = "400 13px Arial, sans-serif";
            ctx.fillText(els.dateInput.value || "", sideX + 18, footerY + 98);

            ctx.strokeStyle = colors.line;
            ctx.beginPath();
            ctx.moveTo(sideX, composerY + 0.5);
            ctx.lineTo(canvasWidth, composerY + 0.5);
            ctx.stroke();
            ctx.fillStyle = colors.muted;
            ctx.font = "400 15px Arial, sans-serif";
            ctx.fillText("Add a comment...", sideX + 56, composerY + 17);
            ctx.fillStyle = colors.accent;
            ctx.font = "700 15px Arial, sans-serif";
            ctx.fillText("Post", sideX + sideWidth - 52, composerY + 17);

            const link = document.createElement("a");
            link.download = "instagram-mockup.png";
            link.href = canvas.toDataURL("image/png");
            link.click();
        }

        setAvatar(state.fallbackAvatar);
        syncText();

