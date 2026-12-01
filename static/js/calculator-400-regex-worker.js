'use strict';

self.onmessage = ({data}) => {
    try {
        const pattern = new RegExp(data.pattern, data.flags);
        const matches = [];
        let count = 0;
        let found;
        while ((found = pattern.exec(data.input)) !== null) {
            count += 1;
            if (matches.length < 50) {
                const text = found[0];
                matches.push(found.index + ': ' + JSON.stringify(text.slice(0, 160)) + (text.length > 160 ? '…' : ''));
            }
            if (!pattern.global) break;
            if (!found[0].length) {
                const point = data.input.codePointAt(pattern.lastIndex);
                pattern.lastIndex += pattern.unicode && point > 0xffff ? 2 : 1;
            }
        }
        self.postMessage({count, matches});
    } catch {
        self.postMessage({error: true});
    }
};

self.postMessage({ready: true});
