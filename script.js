
/* =========================================
   JOVI 2.0
   SCIENTIFIC CALCULATOR + GRAPH ENGINE
========================================= */


/* =========================================
   1. CALCULATOR ELEMENTS
========================================= */

const calculator = document.querySelector(".calculator");

const expressionDisplay = document.getElementById("expression");
const resultDisplay = document.getElementById("result");

const angleButton = document.getElementById("angleMode");
const graphButton = document.getElementById("graphMode");

const calculatorButtons = document.querySelectorAll(
    ".key"
);


/* =========================================
   2. GRAPH ELEMENTS
========================================= */

const graphPanel = document.getElementById("graphPanel");
const closeGraphButton = document.getElementById("closeGraph");

const expressionList = document.getElementById("expressionList");
const expressionCount = document.getElementById("expressionCount");

const addExpressionButton = document.getElementById("addExpression");
const resetGraphButton = document.getElementById("resetGraph");

const graphCanvas = document.getElementById("graphCanvas");
const graphStatus = document.getElementById("graphStatus");

const zoomInButton = document.getElementById("zoomIn");
const zoomOutButton = document.getElementById("zoomOut");

const graphBackspaceButton = document.getElementById(
    "graphBackspace"
);


/* =========================================
   3. APPLICATION STATE
========================================= */

let expression = "";

let angleMode = "DEG";

let audioContext = null;

let graphCreated = false;

let graphScale = 10;

let activeGraphInput = null;


/* =========================================
   4. CHECK LIBRARIES
========================================= */

if (!window.math) {
    console.error("JOVI: Math.js failed to load.");
}

if (!window.Plotly) {
    console.error("JOVI: Plotly failed to load.");
}


/* =========================================
   5. AUDIO ENGINE
========================================= */

function playClickSound() {

    try {

        audioContext ??= new (
            window.AudioContext ||
            window.webkitAudioContext
        )();

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();

        const gain = audioContext.createGain();

        oscillator.type = "sine";

        oscillator.frequency.setValueAtTime(
            850,
            audioContext.currentTime
        );

        oscillator.frequency.exponentialRampToValueAtTime(
            420,
            audioContext.currentTime + 0.035
        );

        gain.gain.setValueAtTime(
            0.045,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + 0.05
        );

        oscillator.connect(gain);

        gain.connect(audioContext.destination);

        oscillator.start();

        oscillator.stop(
            audioContext.currentTime + 0.05
        );

    } catch (error) {

        console.warn("Audio unavailable:", error);

    }

}


/* =========================================
   6. CALCULATOR DISPLAY
========================================= */

function updateDisplay() {

    expressionDisplay.textContent =
        expression || "Ready to calculate";

}


function clearCalculator() {

    expression = "";

    expressionDisplay.textContent = "Ready to calculate";

    resultDisplay.textContent = "0";

}


function deleteLast() {

    expression = expression.slice(0, -1);

    updateDisplay();

}


function appendValue(value) {

    expression += value;

    updateDisplay();

}


/* =========================================
   7. MATHEMATICAL FUNCTIONS
========================================= */

function toRadians(value) {

    return angleMode === "DEG"
        ? value * Math.PI / 180
        : value;

}


function calculatorScope() {

    return {

        sin: value => Math.sin(toRadians(value)),

        cos: value => Math.cos(toRadians(value)),

        tan: value => Math.tan(toRadians(value)),

        pi: Math.PI,

        e: Math.E

    };

}


function prepareExpression(input) {

    return input

        .replaceAll("×", "*")

        .replaceAll("÷", "/")

        .replaceAll("π", "pi")

        .replace(
            /(\d+(?:\.\d+)?)%/g,
            "($1/100)"
        );

}


function evaluateExpression(input) {

    if (!window.math) {
        throw new Error("Math engine unavailable");
    }

    const prepared = prepareExpression(input);

    return math.evaluate(
        prepared,
        calculatorScope()
    );

}


/* =========================================
   8. CALCULATE
========================================= */

function calculate() {

    if (!expression.trim()) return;

    try {

        const answer = evaluateExpression(expression);

        if (
            typeof answer !== "number" ||
            !Number.isFinite(answer)
        ) {

            throw new Error("Invalid result");

        }

        const formattedAnswer =
            Number(answer.toPrecision(12));

        resultDisplay.textContent =
            formattedAnswer.toString();

    } catch (error) {

        resultDisplay.textContent = "Error";

        console.error(
            "JOVI calculation error:",
            error
        );

    }

}


/* =========================================
   9. POSITIVE / NEGATIVE BUTTON
========================================= */

function toggleSign() {

    if (!expression) {

        expression = "-";

    } else {

        const numberMatch = expression.match(
            /(-?)(\d+(?:\.\d*)?|\.\d+)$/
        );

        if (numberMatch) {

            const start =
                expression.length - numberMatch[0].length;

            const number = numberMatch[2];

            const replacement = numberMatch[1]
                ? number
                : "-" + number;

            expression =
                expression.slice(0, start) + replacement;

        } else if (
            expression.startsWith("-(") &&
            expression.endsWith(")")
        ) {

            expression = expression.slice(2, -1);

        } else {

            expression = `-(${expression})`;

        }

    }

    updateDisplay();

}


/* =========================================
   10. ANGLE MODE
========================================= */

angleButton.addEventListener("click", () => {

    angleMode = angleMode === "DEG"
        ? "RAD"
        : "DEG";

    angleButton.textContent = angleMode;

    playClickSound();

});


/* =========================================
   11. CALCULATOR BUTTON EVENTS
========================================= */

calculatorButtons.forEach(button => {

    button.addEventListener("click", () => {

        playClickSound();

        const action = button.dataset.action;

        const value = button.dataset.value;

        if (action === "clear") {

            clearCalculator();

        } else if (action === "delete") {

            deleteLast();

        } else if (action === "calculate") {

            calculate();

        } else if (action === "sign") {

            toggleSign();

        } else if (value !== undefined) {

            appendValue(value);

        }

    });

});


/* =========================================
   12. CALCULATOR KEYBOARD SUPPORT
========================================= */

document.addEventListener("keydown", event => {

    if (
        event.target.matches(".graph-expression") ||
        event.target.matches("textarea") ||
        event.target.matches("input")
    ) {
        return;
    }

    const key = event.key;

    if (/^[0-9.]$/.test(key)) {

        appendValue(key);

    } else if (
        ["+", "-", "*", "/", "^", "(", ")"].includes(key)
    ) {

        event.preventDefault();

        appendValue(key);

    } else if (
        key === "Enter" ||
        key === "="
    ) {

        event.preventDefault();

        calculate();

    } else if (key === "Backspace") {

        deleteLast();

    } else if (key === "Escape") {

        if (!graphPanel.hidden) {

            closeGraph();

        } else {

            clearCalculator();

        }

    } else if (key === "%") {

        appendValue("%");

    }

});


/* =========================================
   13. GRAPH MODE OPEN / CLOSE
========================================= */

function openGraph() {

    calculator.classList.add("graph-active");

    graphPanel.hidden = false;

    graphButton.classList.add("active");

    graphButton.setAttribute(
        "aria-pressed",
        "true"
    );

    playClickSound();

    if (graphCreated) {

        requestAnimationFrame(() => {

            Plotly.Plots.resize(graphCanvas);

        });

    } else {

        requestAnimationFrame(() => {

            renderGraph();

        });

    }

}


function closeGraph() {

    calculator.classList.remove("graph-active");

    graphPanel.hidden = true;

    graphButton.classList.remove("active");

    graphButton.setAttribute(
        "aria-pressed",
        "false"
    );

    playClickSound();

}


graphButton.addEventListener("click", () => {

    if (graphPanel.hidden) {

        openGraph();

    } else {

        closeGraph();

    }

});


closeGraphButton.addEventListener(
    "click",
    closeGraph
);


/* =========================================
   14. EXPRESSION ROW MANAGEMENT
========================================= */

function updateExpressionNumbers() {

    const rows = expressionList.querySelectorAll(
        ".expression-row"
    );

    rows.forEach((row, index) => {

        row.querySelector(
            ".expression-number"
        ).textContent = index + 1;

    });

    expressionCount.textContent = rows.length;

}


function addExpressionRow(value = "") {

    const row = document.createElement("div");

    row.className = "expression-row";


    const number = document.createElement("span");

    number.className = "expression-number";


    const input = document.createElement("input");

    input.className = "graph-expression";

    input.type = "text";

    input.placeholder = "Enter equation...";

    input.value = value;

    input.autocomplete = "off";

    input.spellcheck = false;


    const remove = document.createElement("button");

    remove.className = "remove-expression";

    remove.type = "button";

    remove.textContent = "×";

    remove.setAttribute(
        "aria-label",
        "Remove expression"
    );


    input.addEventListener("focus", () => {

        activeGraphInput = input;

    });


    input.addEventListener("input", () => {

        graphStatus.textContent =
            "Expression edited · Press Enter to plot";

    });


    input.addEventListener("keydown", event => {

        if (event.key === "Enter") {

            event.preventDefault();

            renderGraph();

        }

    });


    remove.addEventListener("click", () => {

        row.remove();

        updateExpressionNumbers();

        renderGraph();

        playClickSound();

    });


    row.append(
        number,
        input,
        remove
    );

    expressionList.appendChild(row);

    updateExpressionNumbers();

    input.focus();

    activeGraphInput = input;

}


/* =========================================
   15. ADD EXPRESSION
========================================= */

addExpressionButton.addEventListener("click", () => {

    addExpressionRow();

    playClickSound();

});


/* =========================================
   16. GRAPH EXPRESSION PARSER
========================================= */

function parseGraphExpression(raw) {

    return raw

        .trim()

        .replace(/^y\s*=\s*/i, "")

        .replace(
            /^f\s*\(\s*x\s*\)\s*=\s*/i,
            ""
        )

        .replaceAll("π", "pi")

        .replaceAll("×", "*")

        .replaceAll("÷", "/");

}


/* =========================================
   17. GRAPH GENERATION
========================================= */

function renderGraph() {

    if (!window.math || !window.Plotly) {

        graphStatus.textContent =
            "Graph libraries unavailable. Check internet connection.";

        return;

    }


    const inputs = [
        ...expressionList.querySelectorAll(
            ".graph-expression"
        )
    ];


    const expressions = inputs
        .map(input => input.value.trim())
        .filter(Boolean);


    if (expressions.length === 0) {

        graphStatus.textContent =
            "Enter an expression to plot.";

        if (graphCreated) {

            Plotly.purge(graphCanvas);

            graphCreated = false;

        }

        return;

    }


    const colours = [
        "#ff9800",
        "#3498ff",
        "#35c98b",
        "#bb85ff",
        "#ff657a",
        "#d5b94f",
        "#53d5d5"
    ];


    const traces = [];

    let validCount = 0;


    expressions.forEach((raw, index) => {

        try {

            const formula = parseGraphExpression(raw);

            const compiled = math.compile(formula);

            const xValues = [];

            const yValues = [];

            const samples = 800;


            for (let i = 0; i <= samples; i++) {

                const x = -graphScale +
                    (2 * graphScale * i / samples);

                xValues.push(x);


                try {

                    const y = compiled.evaluate({
                        x: x
                    });

                    if (
                        typeof y === "number" &&
                        Number.isFinite(y) &&
                        Math.abs(y) < 1e8
                    ) {

                        yValues.push(y);

                    } else {

                        yValues.push(null);

                    }

                } catch {

                    yValues.push(null);

                }

            }


            traces.push({

                x: xValues,

                y: yValues,

                type: "scatter",

                mode: "lines",

                name: raw,

                connectgaps: false,

                line: {
                    color: colours[index % colours.length],
                    width: 3
                }

            });


            validCount++;

        } catch (error) {

            console.warn(
                "Invalid graph expression:",
                raw,
                error
            );

        }

    });


    if (traces.length === 0) {

        graphStatus.textContent =
            "No valid expressions. Check your equations.";

        return;

    }


    const layout = {

        autosize: true,

        paper_bgcolor: "#ffffff",

        plot_bgcolor: "#ffffff",

        font: {
            family: "Inter, sans-serif",
            color: "#222222"
        },

        margin: {
            l: 48,
            r: 18,
            t: 35,
            b: 42
        },

        xaxis: {

            title: "x",

            range: [-graphScale, graphScale],

            zeroline: true,

            zerolinewidth: 2,

            zerolinecolor: "#333333",

            gridcolor: "#dedede",

            dtick: graphScale / 10

        },

        yaxis: {

            title: "y",

            range: [-graphScale, graphScale],

            zeroline: true,

            zerolinewidth: 2,

            zerolinecolor: "#333333",

            gridcolor: "#dedede",

            dtick: graphScale / 10,

            scaleanchor: "x",

            scaleratio: 1

        },

        showlegend: true,

        legend: {

            orientation: "h",

            x: 0,

            y: 1.12,

            font: {
                size: 11
            }

        },

        hovermode: "closest",

        dragmode: "pan"

    };


    const config = {

        responsive: true,

        displaylogo: false,

        scrollZoom: true,

        modeBarButtonsToRemove: [
            "lasso2d",
            "select2d"
        ]

    };


    Plotly.react(
        graphCanvas,
        traces,
        layout,
        config
    );


    graphCreated = true;


    graphStatus.textContent =
        `${validCount} function(s) plotted · x range: ±${graphScale}`;

}


/* =========================================
   18. RESET GRAPH
========================================= */

resetGraphButton.addEventListener("click", () => {

    graphScale = 10;

    renderGraph();

    graphStatus.textContent = "Graph view reset.";

    playClickSound();

});


/* =========================================
   19. ZOOM CONTROLS
========================================= */

zoomInButton.addEventListener("click", () => {

    graphScale = Math.max(
        1,
        graphScale * 0.75
    );

    renderGraph();

    playClickSound();

});


zoomOutButton.addEventListener("click", () => {

    graphScale = Math.min(
        10000,
        graphScale * 1.35
    );

    renderGraph();

    playClickSound();

});


/* =========================================
   20. GRAPH MATHEMATICAL KEYPAD
========================================= */

document.querySelectorAll(
    "[data-graph-key]"
).forEach(button => {

    button.addEventListener("click", () => {

        const inputs = [
            ...expressionList.querySelectorAll(
                ".graph-expression"
            )
        ];

        let activeInput = document.activeElement;

        if (
            !activeInput.classList.contains(
                "graph-expression"
            )
        ) {

            activeInput = activeGraphInput;

        }

        if (
            !activeInput ||
            !expressionList.contains(activeInput)
        ) {

            activeInput = inputs[inputs.length - 1];

        }

        if (!activeInput) return;


        const value = button.dataset.graphKey;

        const start = activeInput.selectionStart ??
            activeInput.value.length;

        const end = activeInput.selectionEnd ??
            activeInput.value.length;


        activeInput.setRangeText(
            value,
            start,
            end,
            "end"
        );


        activeInput.focus();

        activeGraphInput = activeInput;

        graphStatus.textContent =
            "Expression edited · Press Enter to plot";

        playClickSound();

    });

});


/* =========================================
   21. GRAPH BACKSPACE
========================================= */

graphBackspaceButton.addEventListener("click", () => {

    let activeInput = document.activeElement;

    if (
        !activeInput.classList.contains(
            "graph-expression"
        )
    ) {

        activeInput = activeGraphInput;

    }

    if (
        !activeInput ||
        !expressionList.contains(activeInput)
    ) {
        return;
    }


    const start = activeInput.selectionStart ??
        activeInput.value.length;

    const end = activeInput.selectionEnd ??
        activeInput.value.length;


    if (start !== end) {

        activeInput.setRangeText(
            "",
            start,
            end,
            "end"
        );

    } else if (start > 0) {

        activeInput.setRangeText(
            "",
            start - 1,
            end,
            "end"
        );

    }


    activeInput.focus();

    activeGraphInput = activeInput;

});


/* =========================================
   22. INITIALISE JOVI
========================================= */

updateDisplay();

updateExpressionNumbers();

graphPanel.hidden = true;

graphButton.setAttribute(
    "aria-pressed",
    "false"
);

console.log(
    "JOVI 2.0 Scientific Calculator initialized successfully."
);
