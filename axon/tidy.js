// House style for Axon's replies, enforced on the stream in case a model slips past the prompt:
// no em or en dashes, plain hyphens, and [n] citations. Models stream in small chunks, so trailing
// spaces (and a half-sent citation) wait for the next chunk; that way a dash that opens the next
// chunk still comes out as a clean ", " rather than " , ".

export function makeTidy() {
    let carry = "";
    let lineStart = true; // nothing sent yet, or the last thing sent ended a line
    /**
     * @param {string} chunk the next piece of model text
     * @param {boolean} [last] true for the final call, which flushes anything held back
     */
    return function tidy(chunk, last = false) {
        let t = (carry + chunk)
            .replace(/‑/g, "-") // non-breaking hyphen -> hyphen
            .replace(/【(\d{1,2})】/g, "[$1]") // 【1】 -> [1]
            .replace(/[ \t]*—[ \t]*/g, ", ") // em dash -> comma
            .replace(/(\d)–(\d)/g, "$1-$2") // number ranges keep a hyphen
            .replace(/[ \t]*–[ \t]*/g, ", ") // any other en dash -> comma
            .replace(/,(\s*,)+/g, ",")
            .replace(/\n[ \t]*, /g, "\n"); // a dash that opened a line leaves no comma behind
        if (lineStart) t = t.replace(/^[ \t]*, /, "");
        carry = "";
        if (!last) {
            const hold = t.match(/(?:[ \t]+|【\d{0,2})$/);
            if (hold) {
                carry = hold[0];
                t = t.slice(0, -hold[0].length);
            }
        }
        if (t) lineStart = t.endsWith("\n");
        return t;
    };
}
