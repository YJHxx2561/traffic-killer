(function () {
    var KEY = 'tk-theme';
    var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    var toggle = document.querySelector('.dark-switch');
    var select = document.getElementById('themeMode');

    function readMode() {
        var mode = 'system';
        try {
            mode = localStorage.getItem(KEY) || 'system';
        } catch (e) {}
        return (mode === 'light' || mode === 'dark' || mode === 'system') ? mode : 'system';
    }

    function systemDark() {
        return !!(media && media.matches);
    }

    function isDark(mode) {
        return mode === 'dark' || (mode === 'system' && systemDark());
    }

    function apply(mode, persist) {
        var dark = isDark(mode);
        document.body.classList.toggle('dark-mode', dark);
        document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
        if (toggle) toggle.classList.toggle('active', dark);
        if (select && select.value !== mode) select.value = mode;
        if (persist) {
            try {
                localStorage.setItem(KEY, mode);
            } catch (e) {}
        }
    }

    window.tkTheme = {
        get: readMode,
        set: function (mode) {
            apply(mode, true);
        },
        refresh: function () {
            apply(readMode(), false);
        }
    };

    if (select) {
        select.value = readMode();
        select.addEventListener('change', function () {
            window.tkTheme.set(this.value);
        });
    }

    if (media) {
        var onChange = function () {
            if (readMode() === 'system') apply('system', false);
        };
        if (media.addEventListener) media.addEventListener('change', onChange);
        else if (media.addListener) media.addListener(onChange);
    }

    apply(readMode(), false);
})();
