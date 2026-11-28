/** Lesson formulas the renderer must draw in pixels. Name, TeX, display style. */
export const GOLDEN: [string, string, boolean?][] = [
  // Logic and proofs
  ["forall-exists", "\\forall x\\, \\exists y\; (x < y)"],
  ["implication", "\\neg(p \\land q) \\Leftrightarrow \\neg p \\lor \\neg q"],
  ["entails", "\\Gamma \\vdash \\varphi \\implies \\Gamma \\models \\varphi"],
  ["induction", "P(0) \\land \\forall k\\,(P(k) \\to P(k+1)) \\Rightarrow \\forall n\\, P(n)"],
  ["induction-step", "\\sum_{i=1}^{k+1} i = \\frac{k(k+1)}{2} + (k+1) = \\frac{(k+1)(k+2)}{2}", true],
  ["proof-aligned", "\\begin{aligned} (a+b)^2 &= (a+b)(a+b) \\\\ &= a^2 + 2ab + b^2 \\end{aligned}", true],
  ["contradiction", "\\sqrt{2} = \\frac{p}{q} \\Rightarrow p^2 = 2q^2"],
  // Sets
  ["set-builder", "A = \\{\\, x \\in \\mathbb{N} \\mid x \\equiv 1 \\pmod 3 \\,\\}"],
  ["subsets", "A \\subseteq B,\\ B \\subset C,\\ A \\cap B = \\emptyset"],
  ["set-ops", "(A \\cup B) \\setminus C = (A \\setminus C) \\cup (B \\setminus C)"],
  ["number-sets", "\\mathbb{N} \\subset \\mathbb{Z} \\subset \\mathbb{Q} \\subset \\mathbb{R} \\subset \\mathbb{C}"],
  ["product", "A \\times B = \\{(a,b) : a \\in A,\\ b \\in B\\}"],
  ["power-set", "|\\mathcal{P}(S)| = 2^{|S|}"],
  // Theory of computation
  ["delta", "\\delta(q, a) = (q', b, R)"],
  ["tm-tuple", "M = (Q, \\Sigma, \\Gamma, \\delta, q_0, q_{\\text{acc}}, q_{\\text{rej}})"],
  ["tm-type", "\\delta : Q \\times \\Gamma \\to Q \\times \\Gamma \\times \\{L, R\\}"],
  ["tape", "\\head\\ 0\\,1\\,1\\,\\blank\\,\\blank \\quad \\Lmove\\ \\Rmove"],
  ["language", "L = \\{\\, 0^n 1^n \\mid n \\ge 0 \\,\\} \\subseteq \\Sigma^*"],
  ["pumping", "\\forall i \\ge 0:\\ x y^i z \\in L,\\ |y| > 0,\\ |xy| \\le p"],
  ["epsilon-in", "\\varepsilon \\in \\Sigma^* \\quad a \\notin \\emptyset"],
  ["dfa-star", "\\hat{\\delta}(q, wa) = \\delta(\\hat{\\delta}(q, w), a)"],
  ["calligraphic", "\\mathcal{L}(M) = \\{\\, w \\in \\Sigma^* \\mid M \\text{ accepts } w \\,\\}"],
  // Temporal logic
  ["ltl-response", "\\Box(\\mathit{req} \\to \\Diamond \\mathit{grant})"],
  ["ltl-until", "\\G\\,(p \\to \\X\\, q) \\land (p \\U q) \\land \\F\\, r"],
  // Probability and Markov chains
  ["bayes", "P(A \\mid B) = \\frac{P(B \\mid A)\\, P(A)}{P(B)}", true],
  ["expectation", "\\mathbb{E}[X] = \\sum_{x} x \\cdot P(X = x)"],
  ["variance", "\\operatorname{Var}(X) = \\mathbb{E}[X^2] - \\mathbb{E}[X]^2"],
  ["markov-matrix", "P = \\begin{pmatrix} 0.9 & 0.1 \\\\ 0.5 & 0.5 \\end{pmatrix}", true],
  ["stationary", "\\pi P = \\pi, \\quad \\sum_i \\pi_i = 1"],
  ["chain-step", "\\Pr[X_{t+1} = j \\mid X_t = i] = p_{ij}"],
  // Number theory and crypto
  ["diffie-hellman", "A = g^a \\bmod p,\\quad B = g^b \\bmod p,\\quad K = B^a \\bmod p = A^b \\bmod p"],
  ["mod-congruence", "a \\equiv b \\pmod{n} \\iff n \\mid a - b"],
  ["fermat", "a^{p-1} \\equiv 1 \\pmod p"],
  ["gcd", "\\gcd(a, b) = \\gcd(b, a \\bmod b)"],
  ["floor-ceil", "\\lfloor x \\rfloor \\le x \\le \\lceil x \\rceil"],
  // Analysis and layout
  ["sum-limits", "\\sum_{i=1}^{n} i^2 = \\frac{n(n+1)(2n+1)}{6}", true],
  ["product-limits", "\\prod_{k=1}^{n} k = n!", true],
  ["integral", "\\int_0^1 x^2 \\, dx = \\frac{1}{3}", true],
  ["quadratic", "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", true],
  ["cases", "|x| = \\begin{cases} x & x \\ge 0 \\\\ -x & x < 0 \\end{cases}", true],
  [
    "tall-brackets",
    "\\left( \\frac{a}{b} \\right) \\left[ \\frac{1}{2} \\right] \\left\\langle x, y \\right\\rangle",
    true,
  ],
  ["greek", "\\alpha\\beta\\gamma\\delta\\varepsilon\\zeta\\eta\\theta\\lambda\\mu\\pi\\sigma\\phi\\omega"],
  ["greek-caps", "\\Gamma\\Delta\\Theta\\Lambda\\Xi\\Pi\\Sigma\\Phi\\Psi\\Omega"],
  ["confusables", "\\in\\ \\varepsilon\\quad \\subset\\ \\subseteq\\quad x\\ \\times\\quad 0\\ O\\quad l\\ 1\\ I"],
  ["accents", "\\bar{x}\\ \\hat{p}\\ \\vec{v}\\ \\tilde{n}\\ \\overline{AB}"],
]
