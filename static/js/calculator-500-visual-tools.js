(() => {
    'use strict';

    const form = document.querySelector('#catalog-calculation');
    const graphic = document.querySelector('[data-catalog-graphic]');
    const timer = document.querySelector('[data-catalog-timer]');

    if (graphic) {
        const canvas = graphic.querySelector('canvas');
        const download = graphic.querySelector('a');
        const paint = ({matrix, bars}) => {
            const scale = matrix ? 4 : 3;
            canvas.width = (matrix ? matrix.length + 8 : bars.length + 18) * scale;
            canvas.height = matrix ? canvas.width : 140;
            const ink = canvas.getContext('2d');
            ink.fillStyle = '#fff';
            ink.fillRect(0, 0, canvas.width, canvas.height);
            ink.fillStyle = '#111';
            if (matrix) {
                matrix.forEach((row, y) => row.forEach((dark, x) => {
                    if (dark) ink.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale);
                }));
            } else {
                Array.from(bars).forEach((bit, x) => {
                    if (bit === '1') ink.fillRect((x + 11) * scale, 10, scale, 120);
                });
            }
            download.href = canvas.toDataURL('image/png');
            graphic.hidden = false;
        };
        form.addEventListener('catalog-result', ({detail}) => {
            if (detail.graphic) paint(detail.graphic);
        });
        form.addEventListener('catalog-clear', () => {
            graphic.hidden = true;
            download.removeAttribute('href');
        });
    }

    if (timer) {
        const display = timer.querySelector('time');
        const phase = timer.querySelector('[data-clock-phase]');
        const toggle = timer.querySelector('button');
        let clock;
        let runningSince;
        let elapsed = 0;
        let interval;
        const update = () => {
            const current = elapsed + (runningSince === undefined ? 0 : performance.now() - runningSince);
            const passed = current / 1000;
            let seconds = clock.duration ? Math.max(0, Math.ceil(clock.duration - passed)) : Math.floor(passed);
            let label = '';
            if (clock.duration && seconds === 0) {
                clearInterval(interval);
                toggle.disabled = true;
                label = timer.dataset.finished;
            } else if (clock.work) {
                const cycle = clock.work + clock.rest;
                const offset = passed % cycle;
                const focusing = offset < clock.work;
                const boundary = focusing ? clock.work : cycle;
                seconds = Math.ceil(boundary - offset);
                label = `${focusing ? timer.dataset.focus : timer.dataset.break} · ${Math.floor(passed / cycle) + 1}/${clock.cycles}`;
            }
            display.textContent = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
                .map(piece => String(piece).padStart(2, '0')).join(':');
            if (phase.textContent !== label) phase.textContent = label;
        };
        const start = () => {
            runningSince = performance.now();
            toggle.textContent = timer.dataset.pause;
            interval = setInterval(update, 100);
            update();
        };
        toggle.addEventListener('click', () => {
            if (runningSince === undefined) {
                start();
            } else {
                elapsed += performance.now() - runningSince;
                runningSince = undefined;
                clearInterval(interval);
                toggle.textContent = timer.dataset.resume;
                update();
            }
        });
        form.addEventListener('catalog-result', ({detail}) => {
            if (!detail.clock) return;
            clock = detail.clock;
            timer.hidden = false;
            toggle.disabled = false;
            start();
        });
        form.addEventListener('catalog-clear', () => {
            clearInterval(interval);
            runningSince = undefined;
            elapsed = 0;
            timer.hidden = true;
        });
    }
})();
