/* =========================================================================
   Maths for every chapter: KaTeX (stored in assets/vendor/katex, works offline).
   Load order in a chapter:  katex.min.js → contrib/auto-render.min.js → math.js → slides.js
   Write maths as  \( inline \)  or  \[ display \]   ($ signs are left alone, so "$73,000" is safe).
   The macros follow the book's notation table (mybook/shared/notation.tex), so
   formulas can be copied from the .tex sources almost unchanged.
   ========================================================================= */
(function () {
  "use strict";
  window.KATEX_MACROS = {
    // vectors and matrices
    "\\vx": "\\mathbf{x}", "\\vy": "\\mathbf{y}", "\\vw": "\\mathbf{w}", "\\vb": "\\mathbf{b}",
    "\\vz": "\\mathbf{z}", "\\vp": "\\mathbf{p}", "\\vh": "\\mathbf{h}", "\\vzero": "\\mathbf{0}",
    "\\vyhat": "\\hat{\\mathbf{y}}", "\\vtheta": "\\boldsymbol{\\theta}",
    "\\mX": "\\mathbf{X}", "\\mW": "\\mathbf{W}", "\\mI": "\\mathbf{I}",
    "\\mH": "\\mathbf{H}", "\\mZ": "\\mathbf{Z}", "\\vdelta": "\\boldsymbol{\\delta}", "\\vu": "\\mathbf{u}",
    // calculus (Ch 2): \pd{L}{w} = ∂L/∂w
    "\\pd": "\\frac{\\partial #1}{\\partial #2}", "\\argmin": "\\operatorname*{arg\\,min}",
    // Ch 3 optimiser state: gradient g, momentum v, Adam moments m and s, dropout mask r
    "\\vg": "\\mathbf{g}", "\\vv": "\\mathbf{v}", "\\vm": "\\mathbf{m}", "\\vs": "\\mathbf{s}", "\\vr": "\\mathbf{r}",
    "\\symbf": "\\mathbf{#1}",
    // Ch 7: embeddings e, E; RNN pre-activation a, Jacobian J; LSTM/GRU gates f, i, o, cell c, candidate n
    "\\ve": "\\mathbf{e}", "\\mE": "\\mathbf{E}", "\\va": "\\mathbf{a}", "\\mJ": "\\mathbf{J}", "\\mA": "\\mathbf{A}",
    "\\vf": "\\mathbf{f}", "\\vi": "\\mathbf{i}", "\\vo": "\\mathbf{o}", "\\vc": "\\mathbf{c}", "\\vn": "\\mathbf{n}",
    "\\sigmoid": "\\sigma", "\\abs": "\\left\\lvert #1 \\right\\rvert",
    // Ch 8: queries, keys, values; scores S, mask M (\mH, \mZ, \vs above)
    "\\vq": "\\mathbf{q}", "\\vk": "\\mathbf{k}", "\\mQ": "\\mathbf{Q}", "\\mK": "\\mathbf{K}", "\\mV": "\\mathbf{V}",
    "\\mS": "\\mathbf{S}", "\\mM": "\\mathbf{M}",
    // sets, operators
    "\\R": "\\mathbb{R}", "\\E": "\\mathbb{E}", "\\Var": "\\operatorname{Var}",
    "\\T": "^{\\top}", "\\data": "\\mathcal{D}", "\\Normal": "\\mathcal{N}",
    "\\loss": "\\mathcal{L}", "\\reg": "\\lambda", "\\lr": "\\eta",
    "\\softmax": "\\operatorname{softmax}", "\\sign": "\\operatorname{sign}",
    // Ch 5: indicator 1[s>0] and the KL divergence of distillation
    "\\indic": "\\mathbb{1}\\left[#1\\right]", "\\KL": "\\operatorname{KL}",
    "\\norm": "\\left\\lVert #1 \\right\\rVert", "\\dd": "\\mathrm{d}",
    // colour roles of the loss template: data term (navy) + regulariser (pink)
    "\\dataterm": "{\\color{1A2B4C}#1}", "\\regterm": "{\\color{E0006C}#1}",   // no "#" in colours: inside a macro it means "argument"
    "\\hero": "\\colorbox{FCE4EC}{$\\displaystyle #1$}",
    // shape annotation:  \shaped{X}{N\times d}
    "\\shaped": "\\underset{\\scriptscriptstyle #2}{#1}",
    // shape of a whole expression, written after it:  \softmax(…)\mV\;\shape{n\times d_v}
    "\\shape": "\\quad{\\scriptstyle\\color{5F6368}[\\,#1\\,]}"
  };
  window.renderMath = function (root) {
    if (!window.renderMathInElement) return;
    window.renderMathInElement(root || document.body, {
      delimiters: [
        { left: "\\[", right: "\\]", display: true },
        { left: "\\(", right: "\\)", display: false }
      ],
      macros: window.KATEX_MACROS,
      throwOnError: false,
      ignoredClasses: ["code", "nomath"]
    });
  };
  window.renderMath(document.body);
})();
