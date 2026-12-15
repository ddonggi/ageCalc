(() => {
    const banner = document.getElementById('cookie-banner');
    if (!banner) return;

    const getCookie = (key) =>
        document.cookie.split('; ').find(row => row.startsWith(key + '='))?.split('=')[1];

    const setCookie = (key, value, days = 365) => {
        const t = new Date();
        t.setTime(t.getTime() + days * 864e5);
        document.cookie = `${key}=${value};expires=${t.toUTCString()};path=/;SameSite=Lax`;
    };

    if (getCookie('cookieConsent')) return;

    // Measure only the outside of bottom ad slots. Leave in-flow ads alone.
    const root = document.documentElement;
    const slotSelector = 'ins.adsbygoogle, [data-anchor-status], .editorial-ad-slot';
    let slots = [];
    let clearance = 0;

    function updateSpace() {
        let inset = 0;
        for (const slot of slots) {
            const box = slot.getBoundingClientRect();
            if (box.height && box.bottom >= innerHeight - 1 && box.top >= innerHeight / 2 &&
                    getComputedStyle(slot).position === 'fixed') {
                inset = Math.max(inset, innerHeight - box.top);
            }
        }
        root.style.setProperty('--cookie-anchor', inset + 'px');
        clearance = Math.ceil(innerHeight - banner.getBoundingClientRect().top + 12);
        root.style.setProperty('--cookie-clearance', clearance + 'px');
    }

    const sizes = window.ResizeObserver && new ResizeObserver(updateSpace);
    function watchSlots() {
        slots = document.querySelectorAll(slotSelector);
        sizes?.disconnect();
        sizes?.observe(banner);
        for (const slot of slots) sizes?.observe(slot);
        updateSpace();
    }

    const containsSlot = node => node.nodeType === 1 && (node.matches(slotSelector) || node.querySelector(slotSelector));
    const additions = new MutationObserver(records => {
        if (records.some(r => r.type === 'attributes' ||
                [...r.addedNodes, ...r.removedNodes].some(containsSlot))) watchSlots();
    });

    // Removing the extra scroll range under a visible footer would jump the page.
    function releaseSpace() {
        if (scrollY > 0 && root.scrollHeight - innerHeight - scrollY < clearance) return;
        root.style.removeProperty('--cookie-clearance');
        window.removeEventListener('scroll', releaseSpace);
    }

    function dismiss() {
        banner.classList.remove('show');
        sizes?.disconnect();
        additions.disconnect();
        window.removeEventListener('resize', updateSpace);
        root.style.removeProperty('--cookie-anchor');
        window.addEventListener('scroll', releaseSpace, { passive: true });
        releaseSpace();
    }

    banner.querySelector('#accept-cookies')?.addEventListener('click', () => {
        setCookie('cookieConsent', 'accepted');
        dismiss();
        if (window.AgeCalcTracking && typeof window.AgeCalcTracking.init === 'function') {
            window.AgeCalcTracking.init();
        }
    });

    banner.querySelector('#reject-cookies')?.addEventListener('click', () => {
        setCookie('cookieConsent', 'rejected');
        dismiss();
    });

    banner.classList.add('show');
    watchSlots();
    additions.observe(document.body, { childList: true, subtree: true, attributeFilter: ['data-anchor-status'] });
    window.addEventListener('resize', updateSpace);
})();
