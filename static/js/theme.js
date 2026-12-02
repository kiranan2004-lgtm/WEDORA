(function () {
    const root = document.documentElement;
    const storageKey = 'wedora-theme';
    const legacyKey = 'promiselane-theme';
    const meta = document.querySelector('meta[name="color-scheme"]');
    const mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function getStoredTheme() {
        try {
            return window.localStorage.getItem(storageKey) || window.localStorage.getItem(legacyKey);
        } catch (error) {
            return null;
        }
    }

    function applyTheme(theme) {
        if (theme === 'dark' || theme === 'light') {
            root.dataset.theme = theme;
            if (meta) {
                meta.content = theme;
            }
        } else {
            const systemDark = mediaQuery ? mediaQuery.matches : false;
            root.dataset.theme = systemDark ? 'dark' : 'light';
            if (meta) {
                meta.content = 'light dark';
            }
        }
    }

    applyTheme(getStoredTheme());

    if (mediaQuery && mediaQuery.addEventListener) {
        mediaQuery.addEventListener('change', function () {
            if (!getStoredTheme()) {
                applyTheme(null);
                updateToggleUI();
            }
        });
    }

    window.addEventListener('storage', function (event) {
        if (event.key === storageKey) {
            applyTheme(event.newValue);
            updateToggleUI();
        }
    });

    function updateToggleUI() {
        const toggle = document.querySelector('[data-theme-toggle]');
        if (!toggle) {
            return;
        }
        const icon = toggle.querySelector('[data-theme-icon]');
        const label = toggle.querySelector('[data-theme-label]');
        const isDark = root.dataset.theme === 'dark';

        toggle.setAttribute('aria-pressed', String(isDark));
        toggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');

        if (icon) {
            icon.innerHTML = isDark
                ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path></svg>'
                : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
        }
        if (label) {
            label.textContent = isDark ? 'Light mode' : 'Dark mode';
        }
    }

    document.addEventListener('DOMContentLoaded', function () {
        const toggle = document.querySelector('[data-theme-toggle]');
        if (!toggle) {
            return;
        }

        toggle.addEventListener('click', function () {
            const isCurrentlyDark = root.dataset.theme === 'dark';
            const nextTheme = isCurrentlyDark ? 'light' : 'dark';
            const systemIsDark = mediaQuery ? mediaQuery.matches : false;
            const matchesSystem = (nextTheme === 'dark') === systemIsDark;

            try {
                window.localStorage.removeItem(legacyKey);
                if (matchesSystem) {
                    window.localStorage.removeItem(storageKey);
                    applyTheme(null);
                } else {
                    window.localStorage.setItem(storageKey, nextTheme);
                    applyTheme(nextTheme);
                }
            } catch (error) {
                applyTheme(nextTheme);
            }

            updateToggleUI();
        });

        updateToggleUI();
    }, { once: true });
}());
