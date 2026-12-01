'use strict';

function lunchCandidates(menu, category, exclusions) {
    const blocked = exclusions.toLocaleLowerCase().split(/[,，、]/u).map(value => value.trim()).filter(Boolean);
    const dishes = category === 0 ? menu.flat() : menu[category - 1];
    return dishes.filter(dish => !blocked.some(value => dish.toLocaleLowerCase().includes(value)));
}

function drawCandidates(choices, count, random = Math.random) {
    const available = [...choices];
    const drawn = [];
    while (drawn.length < count && available.length) {
        const index = Math.floor(random() * available.length);
        drawn.push(available.splice(index, 1)[0]);
    }
    return drawn;
}

function nicknameCandidates(words, longName) {
    if (!longName) return words;
    return words.flatMap(first => words.filter(second => first !== second).map(second => first + second));
}

if (typeof module !== 'undefined') {
    module.exports = { lunchCandidates, drawCandidates, nicknameCandidates };
}

if (typeof document !== 'undefined') {
    const form = document.querySelector('#photo-lifestyle-form');
    const config = JSON.parse(document.querySelector('#photo-lifestyle-data').textContent);
    const list = document.querySelector('#photo-lifestyle-results');

    form.addEventListener('submit', event => {
        event.preventDefault();
        const isLunch = form.dataset.tool === 'lunch_menu_picker';
        const choices = isLunch
            ? lunchCandidates(config.choices, Number(form.querySelector('#kind').value), form.querySelector('#exclude').value)
            : nicknameCandidates(config.choices[Number(form.querySelector('#tone').value)], form.querySelector('#length').value === '1');
        const results = drawCandidates(choices, isLunch ? 1 : 3);
        list.replaceChildren(...(results.length ? results : [config.empty]).map(text => {
            const item = document.createElement('li');
            item.textContent = text;
            return item;
        }));
    });
    form.querySelector('fieldset').disabled = false;
}
