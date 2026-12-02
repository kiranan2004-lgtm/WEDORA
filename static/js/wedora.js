(function () {
    'use strict';

    function getAuthUser() {
        return document.body ? (document.body.dataset.authUser || '') : '';
    }

    function readJsonStorage(key, fallback) {
        try {
            var raw = window.localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (err) {
            return fallback;
        }
    }

    function writeJsonStorage(key, value) {
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
        } catch (err) {
            // Storage unavailable; fail gracefully
        }
    }

    function initMobileNav() {
        var toggle = document.querySelector('[data-nav-toggle]');
        var menu = document.querySelector('[data-nav-menu]');
        if (!toggle || !menu) return;

        function setOpen(open) {
            menu.classList.toggle('is-open', open);
            toggle.setAttribute('aria-expanded', String(open));
        }

        toggle.addEventListener('click', function () {
            var isOpen = toggle.getAttribute('aria-expanded') === 'true';
            setOpen(!isOpen);
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && menu.classList.contains('is-open')) {
                setOpen(false);
                toggle.focus();
            }
        });

        document.addEventListener('click', function (event) {
            if (!menu.classList.contains('is-open')) return;
            if (!menu.contains(event.target) && !toggle.contains(event.target)) {
                setOpen(false);
            }
        });
    }

    function initPageLoader() {
        var loader = document.getElementById('wedora-loader');
        if (!loader) return;

        document.querySelectorAll('form').forEach(function (form) {
            form.addEventListener('submit', function () {
                if (form.dataset.confirmPending === 'true') return;
                if (typeof form.checkValidity === 'function' && !form.checkValidity()) return;
                loader.classList.add('is-active');
            });
        });

        window.addEventListener('pageshow', function () {
            loader.classList.remove('is-active');
        });
    }

    function initConfirmDialogs() {
        var dialog = document.getElementById('wedora-confirm-dialog');
        if (!dialog) {
            dialog = document.createElement('dialog');
            dialog.id = 'wedora-confirm-dialog';
            dialog.className = 'wedora-dialog';
            dialog.setAttribute('closedby', 'any');
            dialog.setAttribute('aria-labelledby', 'wedora-confirm-title');
            dialog.innerHTML =
                '<div class="wedora-dialog-body">' +
                '  <span class="wedora-dialog-eyebrow">Please confirm</span>' +
                '  <h1 id="wedora-confirm-title">Confirm action</h1>' +
                '  <p id="wedora-confirm-message"></p>' +
                '  <form method="dialog" class="wedora-dialog-actions">' +
                '    <button type="submit" value="cancel" class="wedora-dialog-cancel" autofocus>Cancel</button>' +
                '    <button type="submit" value="confirm" class="wedora-dialog-confirm">Confirm</button>' +
                '  </form>' +
                '</div>';
            document.body.appendChild(dialog);
        }

        if (!('closedBy' in HTMLDialogElement.prototype)) {
            var outside = function (e) {
                var r = dialog.getBoundingClientRect();
                return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
            };
            var pressedOutside = false;
            dialog.addEventListener('pointerdown', function (e) {
                pressedOutside = outside(e);
            });
            dialog.addEventListener('pointerup', function (e) {
                if (pressedOutside && outside(e)) {
                    dialog.close('');
                }
            });
        }

        var pendingForm = null;
        var titleEl = dialog.querySelector('#wedora-confirm-title');
        var msgEl = dialog.querySelector('#wedora-confirm-message');
        var confirmBtn = dialog.querySelector('.wedora-dialog-confirm');

        dialog.addEventListener('close', function () {
            var choice = dialog.returnValue;
            dialog.returnValue = '';
            if (choice === 'confirm' && pendingForm) {
                var formToSubmit = pendingForm;
                pendingForm = null;
                formToSubmit.dataset.confirmed = 'true';
                formToSubmit.dataset.confirmPending = 'false';
                formToSubmit.submit();
            } else {
                if (pendingForm) {
                    pendingForm.dataset.confirmPending = 'false';
                }
                pendingForm = null;
            }
        });

        document.querySelectorAll('form[data-confirm-message]').forEach(function (form) {
            form.addEventListener('submit', function (event) {
                if (form.dataset.confirmed === 'true') {
                    return;
                }
                event.preventDefault();
                if (typeof dialog.showModal !== 'function') {
                    if (window.confirm(form.dataset.confirmMessage)) {
                        form.dataset.confirmed = 'true';
                        form.submit();
                    }
                    return;
                }
                pendingForm = form;
                form.dataset.confirmPending = 'true';
                titleEl.textContent = form.dataset.confirmTitle || 'Confirm action';
                msgEl.textContent = form.dataset.confirmMessage || 'Are you sure you want to continue?';
                confirmBtn.textContent = form.dataset.confirmLabel || 'Confirm';
                dialog.showModal();
            });
        });
    }

    function initShortlist() {
        var user = getAuthUser();
        if (!user) return;
        var storageKey = 'wedora-shortlist:' + user;
        var shortlist = readJsonStorage(storageKey, []);
        var filterBtn = document.querySelector('[data-shortlist-filter]');
        var countEls = document.querySelectorAll('[data-shortlist-count]');
        var filterActive = false;

        function isShortlisted(id) {
            return shortlist.some(function (item) {
                return String(item.id) === String(id);
            });
        }

        function syncCounts() {
            countEls.forEach(function (el) {
                el.textContent = String(shortlist.length);
            });
        }

        function updateButtonUI(btn, active) {
            btn.setAttribute('aria-pressed', String(active));
            btn.classList.toggle('is-shortlisted', active);
            var labelEl = btn.querySelector('[data-shortlist-label]');
            if (labelEl) {
                labelEl.textContent = active ? 'Shortlisted' : 'Shortlist';
            }
        }

        function applyShortlistFilter() {
            var cards = document.querySelectorAll('[data-profile-card]');
            var emptyBox = document.querySelector('[data-shortlist-empty]');
            var visibleCount = 0;
            cards.forEach(function (card) {
                var id = card.dataset.profileId;
                var show = !filterActive || isShortlisted(id);
                card.hidden = !show;
                if (show) visibleCount += 1;
            });
            if (emptyBox) {
                emptyBox.hidden = !(filterActive && visibleCount === 0);
            }
            if (filterBtn) {
                filterBtn.setAttribute('aria-pressed', String(filterActive));
                filterBtn.classList.toggle('is-active', filterActive);
            }
        }

        document.querySelectorAll('[data-shortlist-btn]').forEach(function (btn) {
            var id = btn.dataset.profileId;
            updateButtonUI(btn, isShortlisted(id));

            btn.addEventListener('click', function () {
                if (isShortlisted(id)) {
                    shortlist = shortlist.filter(function (item) {
                        return String(item.id) !== String(id);
                    });
                } else {
                    shortlist.unshift({
                        id: String(id),
                        name: btn.dataset.profileName || 'Member',
                        city: btn.dataset.profileCity || '',
                        url: btn.dataset.profileUrl || '#'
                    });
                    if (shortlist.length > 24) {
                        shortlist = shortlist.slice(0, 24);
                    }
                }
                writeJsonStorage(storageKey, shortlist);
                document.querySelectorAll('[data-shortlist-btn][data-profile-id="' + id + '"]').forEach(function (matchingBtn) {
                    updateButtonUI(matchingBtn, isShortlisted(id));
                });
                syncCounts();
                if (filterActive) {
                    applyShortlistFilter();
                }
            });
        });

        if (filterBtn) {
            filterBtn.addEventListener('click', function () {
                filterActive = !filterActive;
                applyShortlistFilter();
            });
        }

        syncCounts();
    }

    function initRecentProfiles() {
        var user = getAuthUser();
        if (!user) return;
        var storageKey = 'wedora-recent:' + user;
        var recent = readJsonStorage(storageKey, []);

        var trackEl = document.querySelector('[data-track-profile]');
        if (trackEl) {
            var entry = {
                id: trackEl.dataset.profileId,
                name: trackEl.dataset.profileName || 'Member',
                location: trackEl.dataset.profileLocation || '',
                occupation: trackEl.dataset.profileOccupation || '',
                photo: trackEl.dataset.profilePhoto || '',
                url: window.location.pathname
            };
            recent = recent.filter(function (item) {
                return String(item.id) !== String(entry.id);
            });
            recent.unshift(entry);
            if (recent.length > 6) {
                recent = recent.slice(0, 6);
            }
            writeJsonStorage(storageKey, recent);
        }

        var container = document.querySelector('[data-recent-profiles]');
        if (!container) return;
        var list = container.querySelector('[data-recent-list]');
        if (!list || !recent.length) return;

        container.hidden = false;
        list.innerHTML = '';
        recent.forEach(function (item) {
            var link = document.createElement('a');
            link.className = 'recent-pill-card';
            link.href = item.url;

            var avatar = document.createElement('span');
            avatar.className = 'recent-pill-avatar';
            if (item.photo) {
                var img = document.createElement('img');
                img.src = item.photo;
                img.alt = '';
                img.width = 44;
                img.height = 44;
                img.loading = 'lazy';
                avatar.appendChild(img);
            } else {
                avatar.textContent = (item.name || '?').charAt(0).toUpperCase();
            }

            var meta = document.createElement('span');
            meta.className = 'recent-pill-meta';
            var strong = document.createElement('strong');
            strong.textContent = item.name;
            var sub = document.createElement('small');
            sub.textContent = [item.occupation, item.location].filter(Boolean).join(' · ') || 'View profile';
            meta.appendChild(strong);
            meta.appendChild(sub);

            link.appendChild(avatar);
            link.appendChild(meta);
            list.appendChild(link);
        });
    }

    function initErrorFocus() {
        var firstErrorInput = document.querySelector('.has-errors input, .has-errors select, .has-errors textarea');
        if (firstErrorInput && typeof firstErrorInput.focus === 'function') {
            firstErrorInput.setAttribute('aria-invalid', 'true');
            firstErrorInput.focus();
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        initMobileNav();
        initPageLoader();
        initConfirmDialogs();
        initShortlist();
        initRecentProfiles();
        initErrorFocus();
    });
}());
