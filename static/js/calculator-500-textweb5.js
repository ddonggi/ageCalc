(() => {
    'use strict';

    const invalid = () => { throw new RangeError(); };
    const newline = /\r\n|[\n\r\u2028\u2029]/u;
    const textLimit = 20000;
    const countLimit = 1000000000;

    function text(value, limit = textLimit) {
        if (typeof value !== 'string' || value.length > limit) invalid();
        return value;
    }

    function number(value, min, max, integer = false) {
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(String(value).trim())) invalid();
        const n = Number(value);
        if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) invalid();
        return n === 0 ? 0 : n;
    }

    const quantity = (value, min = 0, max = countLimit) => number(value, min, max, true);
    const rate = value => number(value, 0, 100) / 100;
    const bytes = value => new TextEncoder().encode(value).length;

    function graphemes(value, locale) {
        return Array.from(new Intl.Segmenter(locale, {granularity: 'grapheme'}).segment(value), item => item.segment);
    }

    function words(value, locale) {
        const segments = new Intl.Segmenter(locale, {granularity: 'word'}).segment(value);
        const found = [];
        for (const {isWordLike, segment} of segments) {
            if (isWordLike) found.push(segment);
        }
        return found;
    }

    function lines(value) {
        return value === '' ? [] : value.split(newline);
    }

    function characters(v, locale) {
        const input = text(v.input);
        return {
            characters: graphemes(input, locale).length,
            nonspace: graphemes(input.replace(/\s/gu, ''), locale).length,
        };
    }

    function tokens(v) {
        const total = bytes(text(v.input));
        const perToken = number(v.rate, 0.1, 100);
        return {tokens: Math.ceil(total / perToken), bytes: total};
    }

    function reading(v, locale) {
        const count = words(text(v.input), locale).length;
        return {words: count, minutes: count / number(v.speed, 1, 10000)};
    }

    function deduplicate(v) {
        const rows = lines(text(v.input));
        const unique = [...new Set(rows)];
        return {output: unique.join('\n'), removed: rows.length - unique.length};
    }

    function cases(v, locale) {
        const source = text(v.input);
        return {upper: source.toLocaleUpperCase(locale), lower: source.toLocaleLowerCase(locale)};
    }

    function removeLineBreaks(v) {
        if (!['space', 'none'].includes(v.join)) invalid();
        return {output: lines(text(v.input)).join(v.join === 'space' ? ' ' : '')};
    }

    function sortLines(v, locale) {
        if (!['asc', 'desc'].includes(v.order)) invalid();
        const collator = new Intl.Collator(locale, {numeric: true});
        const order = v.order === 'asc' ? 1 : -1;
        return {output: lines(text(v.input)).sort((a, b) => order * collator.compare(a, b)).join('\n')};
    }

    function diff(v) {
        const before = lines(text(v.before));
        const after = lines(text(v.after));
        if (before.length > 600 || after.length > 600) invalid();
        const lengths = Array.from({length: before.length + 1}, () => new Uint16Array(after.length + 1));
        for (let i = before.length - 1; i >= 0; i -= 1) {
            for (let j = after.length - 1; j >= 0; j -= 1) {
                lengths[i][j] = before[i] === after[j] ?
                    1 + lengths[i + 1][j + 1] : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
            }
        }

        const output = [];
        let i = 0;
        let j = 0;
        let added = 0;
        let removed = 0;
        while (i < before.length || j < after.length) {
            if (i < before.length && j < after.length && before[i] === after[j]) {
                output.push('  ' + before[i]);
                i += 1;
                j += 1;
            } else if (i < before.length && (j === after.length || lengths[i + 1][j] >= lengths[i][j + 1])) {
                output.push('- ' + before[i]);
                i += 1;
                removed += 1;
            } else {
                output.push('+ ' + after[j]);
                j += 1;
                added += 1;
            }
        }
        return {added, removed, diff: output.join('\n')};
    }

    function byteCounts(v) {
        const input = text(v.input);
        return {utf8: bytes(input), utf16: input.length * 2, points: [...input].length};
    }

    function preview(v, locale) {
        const limit = quantity(v.limit, 1, 500);
        const units = graphemes(text(v.input, 4000).trim().replace(/\s+/gu, ' '), locale);
        return {preview: units.slice(0, limit).join('') + (units.length > limit ? '…' : ''), length: units.length};
    }

    function keywordDensity(v, locale) {
        const split = value => words(value.normalize('NFC').toLocaleLowerCase(locale), locale);
        const tokens = split(text(v.input));
        const keyword = split(text(v.keyword, 200));
        if (!keyword.length) invalid();
        let matches = 0;
        for (let i = 0; i <= tokens.length - keyword.length;) {
            if (keyword.every((word, index) => word === tokens[i + index])) {
                matches += 1;
                i += keyword.length;
            } else {
                i += 1;
            }
        }
        return {matches, words: tokens.length, density: tokens.length ? 100 * matches / tokens.length : 0};
    }

    function httpUrl(value, allowFragment = true) {
        const input = text(value, 2047).trim();
        if (/[\s\u0000-\u001f\u007f\\]/u.test(input) || !/^https?:\/\/[^/]/i.test(input)) invalid();
        if (!allowFragment && input.includes('#')) invalid();
        let url;
        try {
            url = new URL(input);
        } catch {
            invalid();
        }
        if (url.username || url.password) invalid();
        return url;
    }

    function campaignLink(v) {
        const url = httpUrl(v.url);
        const required = ['source', 'medium', 'campaign'];
        for (const key of [...required, 'term', 'content']) {
            const value = text(v[key], 200).trim();
            if (required.includes(key) && !value) invalid();
            if (value) url.searchParams.set('utm_' + key, value);
        }
        return {output: url.href};
    }

    function robots(v) {
        const agent = text(v.agent, 100).trim();
        if (!/^(?:\*|[a-z_-]+)$/i.test(agent)) invalid();
        const output = ['User-agent: ' + agent];
        for (const [field, directive] of [['disallow', 'Disallow'], ['allow', 'Allow']]) {
            const paths = lines(text(v[field], 4000)).map(line => line.trim()).filter(Boolean);
            for (const path of new Set(paths)) {
                if (!path.startsWith('/') || /[#\s\u0000-\u001f\u007f]/u.test(path)) invalid();
                output.push(directive + ': ' + path);
            }
        }
        if (output.length === 1) output.push('Disallow:');
        if (text(v.sitemap, 2047).trim()) output.push('Sitemap: ' + httpUrl(v.sitemap, false).href);
        return {output: output.join('\n')};
    }

    const escapeMarkup = value => value.replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
    })[char]);

    function urlRows(value, max) {
        const rows = lines(text(value)).map(line => line.trim()).filter(Boolean);
        if (!rows.length || rows.length > max) invalid();
        return rows;
    }

    function sitemap(v) {
        const urls = urlRows(v.input, 200).map(row => httpUrl(row, false));
        const markup = [];
        for (const url of urls) {
            if (url.origin !== urls[0].origin || url.href.length >= 2048) invalid();
            markup.push('  <url><loc>' + escapeMarkup(url.href) + '</loc></url>');
        }
        const unique = [...new Set(markup)];
        const output = ['<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...unique, '</urlset>'].join('\n');
        return {output, count: unique.length};
    }

    function hreflang(v) {
        const urls = new Map();
        for (const row of urlRows(v.input, 100)) {
            const parts = /^([a-z]{2}(?:-[a-z]{4})?(?:-[a-z]{2})?|x-default)\s+(.+)$/i.exec(row);
            if (!parts) invalid();
            const key = parts[1].toLowerCase();
            const lang = key === 'x-default' ? key : Intl.getCanonicalLocales(key)[0];
            if (urls.has(lang)) invalid();
            urls.set(lang, httpUrl(parts[2], false).href);
        }
        const output = Array.from(urls, ([lang, href]) =>
            '<link rel="alternate" hreflang="' + lang + '" href="' + escapeMarkup(href) + '">').join('\n');
        return {output, count: urls.size};
    }

    function structuredData(v) {
        if (!['WebPage', 'WebSite', 'Article'].includes(v.type)) invalid();
        const name = text(v.name, 300).trim();
        const description = text(v.description, 2000).trim();
        if (!name) invalid();
        const payload = {'@context': 'https://schema.org', '@type': v.type, url: httpUrl(v.url).href};
        payload[v.type === 'Article' ? 'headline' : 'name'] = name;
        if (description) payload.description = description;
        return {output: JSON.stringify(payload, null, 2).replace(/</g, '\\u003c')};
    }

    function slug(v, locale) {
        const output = text(v.input, 300).normalize('NFKC').toLocaleLowerCase(locale).normalize('NFC')
            .replace(/[^\p{L}\p{N}\p{M}]+/gu, '-').replace(/^-|-$/g, '');
        if (!/[\p{L}\p{N}]/u.test(output)) invalid();
        return {slug: output, encoded: encodeURIComponent(output)};
    }

    function traffic(v) {
        const clicks = quantity(v.volume) * rate(v.ctr);
        return {clicks, conversions: clicks * rate(v.conversion)};
    }

    function chanceOfHit(probability, attempts) {
        if (!attempts) return 0;
        return -Math.expm1(attempts * Math.log1p(-probability));
    }

    function gacha(v) {
        const probability = rate(v.rate);
        const attempts = quantity(v.attempts);
        const success = chanceOfHit(probability, attempts);
        const failure = attempts ? Math.exp(attempts * Math.log1p(-probability)) : 1;
        return {success: 100 * success, failure: 100 * failure, expected: attempts * probability};
    }

    function enhancement(v) {
        const entries = text(v.rates, 4000).trim().split(/[;\r\n\u2028\u2029]+/u).map(entry => entry.trim()).filter(Boolean);
        if (!entries.length || entries.length > 200) invalid();
        const rates = entries.map(entry => rate(entry.replace(',', '.')));
        const log = rates.reduce((sum, chance) => sum + Math.log(chance), 0);
        return {success: 100 * Math.exp(log), failure: Math.abs(100 * Math.expm1(log))};
    }

    function experience(v) {
        const level = quantity(v.level, 1, 10000);
        const target = quantity(v.target, level, 10000);
        const base = quantity(v.base, 1, 1000000);
        const growth = quantity(v.growth, 0, 1000000);
        const progress = quantity(v.progress, 0, base - 1);
        const levels = target - level;
        const needed = levels ? levels * base + growth * levels * (levels - 1) / 2 - progress : 0;
        return {levels, needed};
    }

    function damagePerSecond(v) {
        const damage = number(v.damage, 0, countLimit);
        const speed = number(v.speed, 0.001, 1000000);
        const magazine = quantity(v.magazine, 1, 1000000);
        const reload = number(v.reload, 0, 3600);
        const cycle = magazine / speed + reload;
        return {burst: damage * speed, sustained: damage * magazine / cycle, cycle};
    }

    function criticalDamage(v) {
        const normal = number(v.damage, 0, countLimit);
        const chance = rate(v.rate);
        const multiplier = number(v.multiplier, 1, 1000);
        const critical = normal * multiplier;
        return {expected: normal + chance * (critical - normal), critical};
    }

    function currencyTime(v) {
        const remaining = Math.max(0, quantity(v.target) - quantity(v.have));
        const hourly = number(v.rate, 0.001, countLimit);
        return {remaining, hours: remaining / hourly};
    }

    function dropChance(v) {
        const probability = rate(v.rate);
        const attempts = quantity(v.attempts);
        const target = rate(v.target);
        const success = 100 * chanceOfHit(probability, attempts);
        if (!target) return {success, required: 0};
        if (probability === 1) return {success, required: 1};
        if (!probability || target === 1) return {success};
        const estimated = Math.log1p(-target) / Math.log1p(-probability);
        const rounded = Math.ceil(estimated);
        if (!Number.isSafeInteger(rounded)) return {success};
        const required = rounded > 1 && chanceOfHit(probability, rounded - 1) >= target ? rounded - 1 : rounded;
        return {success, required};
    }

    function winRate(v) {
        const wins = quantity(v.wins);
        const losses = quantity(v.losses);
        const games = wins + losses;
        const target = number(v.target, 0, 100) * 10000;
        const scaled = Math.round(target);
        if (Math.abs(target - scaled) > Math.max(1, scaled) * Number.EPSILON) invalid();
        const numerator = scaled * games - wins * 1000000;
        const actual = games ? 100 * wins / games : undefined;
        if (!games) return {rate: actual, required: 1};
        if (numerator <= 0) return {rate: actual, required: 0};
        if (scaled === 1000000) return {rate: actual, required: undefined};
        return {rate: actual, required: Math.ceil(numerator / (1000000 - scaled))};
    }

    function kda(v) {
        const kills = quantity(v.kills);
        const deaths = Math.max(1, quantity(v.deaths));
        const assists = quantity(v.assists);
        return {kda: (kills + assists) / deaths, kd: kills / deaths};
    }

    function elo(v) {
        const rating = number(v.rating, 0, 10000);
        const opponent = number(v.opponent, 0, 10000);
        const k = number(v.k, 1, 1000);
        const score = number(v.score, 0, 1);
        if (![0, 0.5, 1].includes(score)) invalid();
        const expected = 1 / (1 + 10 ** ((opponent - rating) / 400));
        const change = k * (score - expected);
        return {expected: 100 * expected, change, rating: rating + change, opponent: opponent - change};
    }

    Object.assign(globalThis.AgeCalc100 ||= {}, {
        401: characters,
        402: (v, locale) => ({words: words(text(v.input), locale).length}),
        403: tokens, 404: reading, 405: deduplicate, 406: cases, 407: removeLineBreaks, 408: sortLines,
        409: diff, 410: byteCounts, 411: preview, 412: preview, 413: keywordDensity, 414: campaignLink,
        415: robots, 416: sitemap, 417: hreflang, 418: structuredData, 419: slug, 420: traffic,
        421: gacha, 422: enhancement, 423: experience, 424: damagePerSecond, 425: criticalDamage, 426: currencyTime,
        427: dropChance, 428: winRate, 429: kda, 430: elo,
    });
})();
