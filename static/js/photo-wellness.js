'use strict';

(() => {
    const bmiCutoffs = {
        korea: [18.5, 23, 25, 30, 35],
        international: [18.5, 25, 30],
    };
    const genotypes = {A: ['AA', 'AO'], B: ['BB', 'BO'], AB: ['AB'], O: ['OO']};
    const bloodTypes = Object.keys(genotypes);

    function bmiResult(heightCm, weightKg, reference, age, sex) {
        if (!Number.isFinite(heightCm) || heightCm <= 0 || !Number.isFinite(weightKg) || weightKg <= 0) {
            return null;
        }
        if (age !== undefined && (!Number.isInteger(age) || age < 20)) return null;
        const bmi = weightKg / (heightCm / 100) ** 2;
        if (!Number.isFinite(bmi) || bmi <= 0) return null;
        const category = bmiCutoffs[reference].filter(cutoff => bmi >= cutoff).length;
        // Deurenberg et al. (1991) used 1 for male and 0 for female in this regression.
        const mayEstimate = age >= 20 && age <= 83 && bmi >= 13.9 && bmi <= 40.9
            && (sex === 'male' || sex === 'female');
        const fat = mayEstimate ? 1.2 * bmi + 0.23 * age - 10.8 * Number(sex === 'male') - 5.4 : null;
        return {bmi, category, fat};
    }

    function aboResult(firstType, secondType, firstGenotype = '', secondGenotype = '') {
        if (!bloodTypes.includes(firstType) || !bloodTypes.includes(secondType)) return null;
        if (firstGenotype && !genotypes[firstType].includes(firstGenotype)) return null;
        if (secondGenotype && !genotypes[secondType].includes(secondGenotype)) return null;
        const firstChoices = firstGenotype ? [firstGenotype] : genotypes[firstType];
        const secondChoices = secondGenotype ? [secondGenotype] : genotypes[secondType];
        const counts = {A: 0, B: 0, AB: 0, O: 0};
        for (const first of firstChoices) {
            for (const second of secondChoices) {
                for (const firstAllele of first) {
                    for (const secondAllele of second) {
                        const alleles = firstAllele + secondAllele;
                        const type = alleles.includes('A') && alleles.includes('B')
                            ? 'AB' : (alleles.includes('A') ? 'A' : (alleles.includes('B') ? 'B' : 'O'));
                        counts[type]++;
                    }
                }
            }
        }
        const possible = bloodTypes.filter(type => counts[type] > 0);
        const probabilities = firstChoices.length === 1 && secondChoices.length === 1
            ? Object.fromEntries(bloodTypes.map(type => [type, counts[type] * 25])) : null;
        return {possible, probabilities};
    }

    if (typeof module !== 'undefined' && module.exports) module.exports = {bmiResult, aboResult};
    if (typeof document === 'undefined') return;

    const form = document.getElementById('wellness-form');
    if (!form) return;

    const byId = id => document.getElementById('wellness-' + id);
    const result = byId('result');
    const answer = byId('answer');
    const error = byId('error');
    const locale = document.documentElement.lang;
    const percent = new Intl.NumberFormat(locale, {style: 'percent', maximumFractionDigits: 1});

    function showBmi() {
        const ageInput = byId('age');
        const age = ageInput.value === '' ? undefined : ageInput.valueAsNumber;
        const sex = byId('sex').value;
        const output = bmiResult(byId('height').valueAsNumber, byId('weight').valueAsNumber,
            form.dataset.reference, age, sex);
        if (!output) return false;
        const decimals = new Intl.NumberFormat(locale, {minimumFractionDigits: 2, maximumFractionDigits: 2});
        byId('bmi').textContent = decimals.format(output.bmi) + ' kg/m²';
        byId('category').textContent = JSON.parse(form.dataset.categories)[output.category];
        byId('fat-result').hidden = output.fat === null;
        byId('fat').textContent = output.fat === null ? '' : percent.format(output.fat / 100);
        byId('fat-optional').hidden = output.fat !== null || (age !== undefined && sex !== '');
        byId('fat-outside').hidden = output.fat !== null || age === undefined || sex === '';
        return true;
    }

    function setupGenotype(parent) {
        const bloodType = byId('type-' + parent);
        const genotype = byId('genotype-' + parent);
        function update() {
            const options = genotypes[bloodType.value] || [];
            const choices = options.map(value => new Option(value, value));
            if (options.length !== 1) choices.unshift(new Option(form.dataset.unknown, ''));
            genotype.replaceChildren(...choices);
            genotype.disabled = options.length < 2;
        }
        bloodType.addEventListener('change', update);
        update();
    }

    function showAbo() {
        const output = aboResult(byId('type-1').value, byId('type-2').value,
            byId('genotype-1').value, byId('genotype-2').value);
        if (!output) return false;
        byId('possible').textContent = new Intl.ListFormat(locale).format(output.possible);
        byId('probabilities').hidden = output.probabilities === null;
        byId('unresolved').hidden = output.probabilities !== null;
        if (output.probabilities) {
            const selected = [byId('genotype-1').value, byId('genotype-2').value];
            byId('combination').textContent = selected.join(' × ');
            for (const type of bloodTypes) {
                byId('probability-' + type).textContent = percent.format(output.probabilities[type] / 100);
            }
        }
        return true;
    }

    const isBmi = form.dataset.tool === 'bmi';
    if (!isBmi) {
        setupGenotype(1);
        setupGenotype(2);
    }
    form.addEventListener('input', () => {
        result.hidden = true;
        error.textContent = '';
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (!(isBmi ? showBmi() : showAbo())) {
            result.hidden = true;
            error.textContent = form.dataset.error;
            return;
        }
        result.hidden = false;
        answer.focus();
    });
    form.querySelector('fieldset').disabled = false;
})();
