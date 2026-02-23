// ===================
// INITIAL SETUP
// ===================
const jsPsych = initJsPsych({
  display_element: 'jspsych-target'
});

const new_subject_id = 'subj_' + Math.random().toString(36).substring(2, 10);

let allTrials = [];
let currentBlock = 0;
let predictionDraws = [];
let predictedOutcomes = Array(16).fill(null);
let allCausalRulePredictions = [];
let allOutcomePredictions = [];
let allRandomizedOrders = []; 
let blockOrdersRecorded = new Set(); 
let explOrder = []; 

// ===================
// SHUFFLE HELPER
// ===================
function shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// ===================
// URN AND RULE SETUP
// ===================
const fixedUrnColors = {
  A: 'orange',
  B: 'blue',
  C: 'purple',
  D: 'hotpink'
};

const urnLabels = {
  A: 'A (orange)',
  B: 'B (blue)',
  C: 'C (purple)',
  D: 'D (pink)'
};

// Random probability assignment
const shuffledProbs = shuffleArray([0.9, 0.6, 0.4, 0.1]);
const urnMap = Object.fromEntries(
  Object.keys(fixedUrnColors).map((key, idx) => [
    key,
    { color: fixedUrnColors[key], prob: shuffledProbs[idx] }
  ])
);

const positionByProb = Object.fromEntries(
  Object.entries(urnMap).map(([key, urn]) => [urn.prob, key])
);

const [highKey, medHighKey, medLowKey, lowKey] = [
  0.9, 0.6, 0.4, 0.1
].map(prob => positionByProb[prob]);

const labelByRole = {
  high: urnMap[highKey].color === 'hotpink' ? 'pink' : urnMap[highKey].color,
  medHigh: urnMap[medHighKey].color === 'hotpink' ? 'pink' : urnMap[medHighKey].color,
  medLow: urnMap[medLowKey].color === 'hotpink' ? 'pink' : urnMap[medLowKey].color,
  low: urnMap[lowKey].color === 'hotpink' ? 'pink' : urnMap[lowKey].color
};

// ===================
// TRIAL LABELING SYSTEM
// ===================

function getStandardComboId(draw) {

  const W_present = draw[highKey] !== 'lightgrey' ? 1 : 0;    
  const X_present = draw[medHighKey] !== 'lightgrey' ? 1 : 0;
  const Y_present = draw[medLowKey] !== 'lightgrey' ? 1 : 0;  
  const Z_present = draw[lowKey] !== 'lightgrey' ? 1 : 0;    
  
  const patternToComboId = {
    '0000': 1,   // None
    '1000': 2,   // W only
    '0100': 3,   // X only  
    '0010': 4,   // Y only
    '0001': 5,   // Z only
    '1100': 6,   // WX
    '1010': 7,   // WY
    '1001': 8,   // WZ
    '0110': 9,   // XY
    '0101': 10,  // XZ
    '0011': 11,  // YZ
    '1110': 12,  // WXY
    '1101': 13,  // WXZ
    '1011': 14,  // WYZ
    '0111': 15,  // XYZ
    '1111': 16   // WXYZ
  };
  
  const binaryString = `${W_present}${X_present}${Y_present}${Z_present}`;
  const comboId = patternToComboId[binaryString];
  
  return {
    combo_id: comboId,
    W_present,
    X_present, 
    Y_present,
    Z_present,
    binary_label: parseInt(binaryString, 2)
  };
}

// ===================
// RULE DEFINITIONS
// ===================
const rules = {
  rule1: {
    evaluate: (draws, keys) => (draws[keys.highKey] !== 'lightgrey' && draws[keys.lowKey] !== 'lightgrey') || draws[keys.medLowKey] !== 'lightgrey'
  },
  rule2: {
    evaluate: (draws, keys) => (draws[keys.highKey] !== 'lightgrey' || draws[keys.lowKey] !== 'lightgrey') && draws[keys.medLowKey] !== 'lightgrey'
  },
  rule3: {
    evaluate: (draws, keys) => draws[keys.highKey] !== 'lightgrey' && draws[keys.medHighKey] !== 'lightgrey' && draws[keys.lowKey] !== 'lightgrey'
  },
  rule4: {
    evaluate: (draws, keys) => draws[keys.highKey] !== 'lightgrey' && [draws[keys.medHighKey], draws[keys.medLowKey], draws[keys.lowKey]].filter(c => c !== 'lightgrey').length >= 1
  },
  rule5: {
    evaluate: (draws, keys) => {const count = [draws[keys.highKey], draws[keys.medLowKey], draws[keys.lowKey]].filter(c => c !== 'lightgrey').length;
      return count === 1;
    }
  },
  rule6: {
    evaluate: (draws, keys) => (draws[keys.highKey] !== 'lightgrey') !== (draws[keys.lowKey] !== 'lightgrey')
  }
};

// Use the group variable defined in the HTML file
const selectedRuleKey = group;
const selectedRule = rules[selectedRuleKey];

// ===================
// HELPER FUNCTIONS
// ===================
function rule(draw) {
  return selectedRule.evaluate(draw, { highKey, medHighKey, medLowKey, lowKey });
}

function generateAllDraws() {
  const options = {
    A: [urnMap.A.color, "lightgrey"],
    B: [urnMap.B.color, "lightgrey"],
    C: [urnMap.C.color, "lightgrey"],
    D: [urnMap.D.color, "lightgrey"]
  };
  const all = [];
  for (const A of options.A)
    for (const B of options.B)
      for (const C of options.C)
        for (const D of options.D)
          all.push({ A, B, C, D });
  return all;
}

function generateRandomTrials() {
  const allCombinations = generateAllDraws();
  
  const shuffledCombinations = shuffleArray([...allCombinations]);
  
  return shuffledCombinations.map((draw, index) => {
    const labelInfo = getStandardComboId(draw);
    return {
      combo_id: labelInfo.combo_id,
      draw: draw,
      result: rule(draw) ? 'win' : 'loss',
      W_present: labelInfo.W_present,
      X_present: labelInfo.X_present,
      Y_present: labelInfo.Y_present,
      Z_present: labelInfo.Z_present,
      binary_label: labelInfo.binary_label
    };
  });
}

function cyclePrediction(box) {
  const index = +box.dataset.index;
  const current = predictedOutcomes[index];
  const next = current === null ? 'win' : current === 'win' ? 'loss' : null;
  predictedOutcomes[index] = next;

  box.style.backgroundColor = next === 'win' ? 'green'
                          : next === 'loss' ? 'red'
                          : 'white';

  box.textContent = ''; 
  box.style.color = 'transparent'; 
  box.style.fontWeight = 'normal';
}

// ===================
// SAVE DATA TO SERVER
// ===================
function saveDataToServerAsCSV(done = null) {
  const csv = jsPsych.data.get().csv();
  const filename = `causal_exp2_${new_subject_id}.csv`;

  fetch('save_data.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ filename, filedata: csv })
  })
    .then(res => res.text())
    .then(result => {
      if (result.trim() === 'success') {
        if (done) done(true);
        else alert("Data saved successfully!");
      } else {
        alert("Server returned error.");
        if (done) done(false);
      }
    })
    .catch(err => {
      console.error('Fetch error:', err);
      alert("There was a problem saving your data.");
      if (done) done(false);
    });
}

// ===================
// RENDERING FUNCTIONS
// ===================
function renderUrnSummary() {
  const urns = ['A', 'B', 'C', 'D'];
  const colorMap = { A: 'orange', B: 'blue', C: 'purple', D: 'hotpink' };
  const labelMap = { A: 'orange', B: 'blue', C: 'purple', D: 'pink' };

  return '<div class="urn-display">' + urns.map(urn => {
    const pColored = urnMap[urn].prob;
    const totalBalls = 20;
    const coloredCount = Math.round(pColored * totalBalls);

    const cells = Array.from({ length: totalBalls }, (_, i) => {
      const fill = i < coloredCount ? colorMap[urn] : 'lightgrey';
      return `<div class="ball" style="background-color:${fill}"></div>`;
    }).join('');

    return `<div>
      <div class="urn-label urn-label-${urn}">${urn} (${labelMap[urn]})</div>
      <div class="urn">${cells}</div>
    </div>`;
  }).join('') + '</div>';
}

function renderObservationHistory(trials) {
  return trials.map(trial => {
    return `<div class="draw-row">
      ${['A', 'B', 'C', 'D'].map(urn => {
        return `<div class="draw-cell">
          <div class="ball-wrapper">
            <div class="ball small" style="background-color:${trial.draw[urn]}"></div>
          </div>
        </div>`;
      }).join('')}
      <div class="draw-cell">
        <div class="result-box" style="background-color:${trial.result === 'win' ? 'green' : 'red'}"></div>
      </div>
    </div>`;
  }).join('');
}

// ===================
// EXAMPLE BLOCK
// ===================
function runExampleBlockNoExplanation(jsPsych, timeline) {
  const exampleUrns = ['A', 'B'];
  const exampleUrnProbs = { A: 0.9, B: 0.4 };
  const exampleDraws = [
    { draw: { A: 'orange', B: 'lightgrey' }, result: 'win' },
    { draw: { A: 'lightgrey', B: 'blue' }, result: 'win' }
  ];
  const exampleCombinations = [
    { A: 'orange', B: 'lightgrey' },
    { A: 'lightgrey', B: 'blue' },
    { A: 'orange', B: 'blue' },
    { A: 'lightgrey', B: 'lightgrey' }
  ];
  let examplePredictedOutcomes = Array(exampleCombinations.length).fill(null);
  let examplePredictionDraws = []; 
  let drawIndex = 0;

  function renderUrnSummaryShort() {
    const colorMap = { A: 'orange', B: 'blue' };
    return '<div class="urn-display">' + exampleUrns.map(urn => {
      const pColored = exampleUrnProbs[urn];
      const coloredCount = Math.round(pColored * 20);
      const cells = Array.from({ length: 20 }, (_, i) => {
        const fill = i < coloredCount ? colorMap[urn] : 'lightgrey';
        return `<div class="ball" style="background-color:${fill}"></div>`;
      }).join('');
      return `<div>
        <div class="urn-label urn-label-${urn}">${urn} (${colorMap[urn]})</div>
        <div class="urn">${cells}</div>
      </div>`;
    }).join('') + '</div>';
  }

  function renderExampleObservationHistory(trials) {
    return trials.map(trial => {
      return `<div class="draw-row">
        ${exampleUrns.map(urn => {
          return `<div class="draw-cell">
            <div class="ball-wrapper">
              <div class="ball small" style="background-color:${trial.draw[urn]}"></div>
            </div>
          </div>`;
        }).join('')}
        <div class="draw-cell">
          <div class="result-box" style="background-color:${trial.result === 'win' ? 'green' : 'red'}"></div>
        </div>
      </div>`;
    }).join('');
  }

  // Phase 1: Observation 
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: () => `
  <div class="instructions-container">
    <h2>Example Observation</h2>

    <div id="example-observation-text">
      <p>To get familiar with the game, you will first play a simpler version using only two urns.</p> 
      
      <p>When you click the <b>'Draw sample'</b> button, one ball will be drawn at random from each of the two urns.
      After each draw, we will tell you whether the outcome was a win or a loss.</p><br>
    </div>

    <div class="center-button" style="text-align: center;">
      <p id="remaining-samples">Remaining samples: 2</p>
    </div>

    <div id="draw-table-container" style="display:none;">
      <div class="draw-sample-box">
        <div class="draw-table" id="example-draw-table"></div>
      </div>
      <div id="example-feedback-box" style="text-align: center; font-size: 1.1em; margin-top: 20px;"></div>
    </div>

    <div class="center-button" style="text-align: center; margin-top: 20px;">
      <button id="draw-example-btn" class="jspsych-btn">Draw sample</button>
    </div>

    <div class="urn-display-below">${renderUrnSummaryShort()}</div>
  </div>
`,
    choices: "NO_KEYS",
    on_load: () => {
      const drawBtn = document.getElementById("draw-example-btn");
      const drawTable = document.getElementById("example-draw-table");
      const feedbackBox = document.getElementById("example-feedback-box");
      const remaining = document.getElementById("remaining-samples");
      const textDiv = document.getElementById("example-observation-text");
      const drawTableContainer = document.getElementById("draw-table-container");

      drawIndex = 0;  
      remaining.textContent = "Remaining samples: " + (exampleDraws.length - drawIndex);

      drawTable.innerHTML = `<div class="draw-row header-row">
        ${exampleUrns.map(urn => `<div class="draw-cell header-cell">${urn}</div>`).join('')}
        <div class="draw-cell header-cell"></div>
      </div>`;

      drawBtn.onclick = () => {
        if (drawIndex < exampleDraws.length) {
          const trial = exampleDraws[drawIndex];
          const { draw, result } = trial;

          let rowHTML = `<div class="draw-row">`;
          exampleUrns.forEach(urn => {
            rowHTML += `<div class="draw-cell"><div class="ball-wrapper">
              <div class="ball small" style="background-color:${draw[urn]}"></div>
            </div></div>`;
          });
          rowHTML += `<div class="draw-cell"><div class="result-box" style="background-color:${result === 'win' ? 'green' : 'red'}"></div></div></div>`;

          drawTable.innerHTML += rowHTML;
          
          feedbackBox.innerHTML = ``;
        
          if (drawIndex === 0) {
            drawTableContainer.style.display = "block"; 
          }
        
          drawIndex++;
          remaining.textContent = "Remaining samples: " + (exampleDraws.length - drawIndex);

          if (drawIndex === 1 && textDiv) {
            textDiv.innerHTML = `
            <p>In this first trial, you draw an <b>orange</b> ball from urn <b>A</b> and a <b>grey</b> ball from urn <b>B</b>. 
            This trial results in a <b>win</b>, indicated by the green square to the right of the draw (for a loss, you'd see a red square).</p><br>
            `;
          }

          if (drawIndex === 2 && textDiv) {
            textDiv.innerHTML = `
            <p>In this second trial, you got a <b>grey</b> ball from urn <b>A</b> and a <b>blue</b> ball from urn <b>B</b>. 
            The outcome is again a <b>win</b>. 
            The rule that links observations and outcomes is the <b>same</b> for every trial in a given game. 
            These observations are meant to help you begin identifying the rule that determines when a win occurs. 
            In this case, it must be a condition that is satisfied by both the first and second trials.</p><br>
            `;
          }

          if (drawIndex === exampleDraws.length) {
            drawBtn.textContent = "Continue";
            drawBtn.onclick = () => {
              jsPsych.finishTrial({});
            };
          }
        }
      };
    },
    data: { questionID: "example_observation" },
  });

  // Phase 2: Prediction 
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: () => {
      const shuffledIndices = Array.from({length: exampleCombinations.length}, (_, i) => i);
      for (let i = shuffledIndices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledIndices[i], shuffledIndices[j]] = [shuffledIndices[j], shuffledIndices[i]];
      }
      examplePredictionDraws = shuffledIndices.map(i => exampleCombinations[i]);
      examplePredictedOutcomes = Array(examplePredictionDraws.length).fill(null);

      return `
        <div class="instructions-container">
          <h2>Example Prediction</h2>
          <p>After seeing a few observation trials, you will be shown all possible combinations of draws from the two urns. Some combinations will be familiar, as they appeared in the previous section; others will be new.</p>
          
          <p>Your task is to predict whether each trial will result in a win or a loss based on what you've learned. Your predictions should reflect what you believe the conditions for winning are.
          On the right side of the page, you can see all your previous observations to help you make these predictions.</p>

          <p>For each trial, click the square to the right to mark your prediction. <span class="win"><b>Green</b></span> = a win, <span class="lose"><b>Red</b></span> = a loss, and <b>Blank</b> = no decision made yet.
          You can click multiple times to cycle through the options. You will need to make a prediction for <b>every trial</b> before you can move on.</p>
        </div>

        <div class="inference-container">
          <div id="custom-block-0">
          <div id="custom-block-1">
            <h3>Predict:</h3>
            <div class="draw-sample-box">
              <div class="draw-table">
                <div class="draw-row header-row">
                  ${exampleUrns.map(urn => `<div class="draw-cell header-cell">${urn}</div>`).join('')}
                  <div class="draw-cell header-cell"></div>
                </div>
                ${examplePredictionDraws.map((draw, idx) => `
                  <div class="draw-row">
                    ${exampleUrns.map(urn => `<div class="draw-cell">
                      <div class="ball small" style="background-color:${draw[urn]}"></div>
                    </div>`).join('')}
                    <div class="draw-cell">
                      <div class="result-box outcome-box" data-index="${idx}" onclick="cycleExamplePrediction(this)"></div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <div id="custom-block-1">
            <h3>Observation history:</h3>
            <div class="draw-sample-box">
              <div class="draw-table">
                <div class="draw-row header-row">
                  ${exampleUrns.map(urn => `<div class="draw-cell header-cell">${urn}</div>`).join('')}
                  <div class="draw-cell header-cell"></div>
                </div>
                ${renderExampleObservationHistory(exampleDraws)}
              </div>
            </div>
          </div>
        </div>

        <p id="error-msg-example" style="color:red; display:none;">Please make a prediction for all scenarios.</p>

        <div class="center-button" style="text-align: center;">
          <button class="jspsych-btn" id="submit-example">Submit</button>
        </div>
        
        <div class="urn-display-below">${renderUrnSummaryShort()}</div>
      `;
    },
    choices: "NO_KEYS",
    on_load: () => {
      window.cycleExamplePrediction = (box) => {
        const idx = +box.dataset.index;
        const current = examplePredictedOutcomes[idx];
        const next = current === null ? 'win' : current === 'win' ? 'loss' : null;
        examplePredictedOutcomes[idx] = next;
        box.style.backgroundColor = next === 'win' ? 'green' : next === 'loss' ? 'red' : 'white';
        box.textContent = '';
      };

      document.getElementById("submit-example").onclick = () => {
        const incomplete = examplePredictedOutcomes.some(p => p === null);
        if (incomplete) {
          document.getElementById("error-msg-example").style.display = 'block';
        } else {
          document.getElementById("error-msg-example").style.display = 'none';
          jsPsych.finishTrial({
            predictions: examplePredictedOutcomes
          });
        }
      };
    },
    data: { questionID: "example_predictions" },
  });

  // Phase 3: Inference 
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: () => {
      const predictionTableRows = examplePredictionDraws.map((draw, idx) => {
        const prediction = examplePredictedOutcomes[idx];
        const color = prediction === 'win' ? 'green' : prediction === 'loss' ? 'red' : 'white';
        return `
          <div class="draw-row">
            ${exampleUrns.map(urn => `<div class="draw-cell">
              <div class="ball small" style="background-color:${draw[urn]}"></div>
            </div>`).join('')}
            <div class="draw-cell">
              <div class="result-box" style="background-color:${color};"></div>
            </div>
          </div>
        `;
      }).join('');

      return `
      <div class="instructions-container">
        <h2>Example Inference</h2>
        <p>After making your predictions, you will be asked to explain what you think the rule for winning is.
        In other words, what were you basing your predictions on? You can refer to your predictions on the left side of the page as you write your explanation.
        Please <b>describe the rule in your own words</b>.</p>
      </div>

      <div id="custom-block-0">
        <div id="custom-block-1">
          <h3>Your Predictions:</h3>
          <div class="draw-sample-box">
            <div class="draw-table">
              <div class="draw-row header-row">
                ${exampleUrns.map(urn => `<div class="draw-cell header-cell">${urn}</div>`).join('')}
                <div class="draw-cell header-cell"></div>
              </div>
              ${predictionTableRows}
            </div>
          </div>
        </div>

        <div id="custom-block-1">
          <h3>Describe the winning rule:</h3>
          <div style="margin-top: 20px;">
            <textarea id="inference-input" rows="10" cols="50"></textarea>
            <p id="inference-error" style="color: red; display: none;">Please enter your description before continuing.</p>
            <div style="text-align: center; margin-top: 20px;">
              <button class="jspsych-btn" id="inference-submit-btn">Submit</button>
            </div>
          </div>
        </div>
      </div>

      <div class="urn-display-below">${renderUrnSummaryShort()}</div>
      `;
    },
    choices: "NO_KEYS",
    on_load: () => {
      document.getElementById("inference-submit-btn").onclick = () => {
        const input = document.getElementById("inference-input").value.trim();
        if (input === "") {
          document.getElementById("inference-error").style.display = "block";
        } else {
          jsPsych.finishTrial({ response: { inference: input } });
        }
      };
    },
    data: { questionID: "example_inference" },
  });

  // Feedback 
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: () => {
      const actualAnswers = ['win', 'win', 'win', 'loss']; 
      const correctSymbol = '<span style="font-size: 20px; color: green;">✓</span>';
      const wrongSymbol = '<span style="font-size: 20px; color: red;">✗</span>';

      const feedbackRows = examplePredictionDraws.map((draw, idx) => {
        const predicted = examplePredictedOutcomes[idx];

        const originalIndex = exampleCombinations.findIndex(combo => 
          exampleUrns.every(urn => combo[urn] === draw[urn])
        );
        const actual = actualAnswers[originalIndex];
        const isCorrect = predicted === actual;
        const feedback = isCorrect ? correctSymbol : wrongSymbol;
        const outcomeColor = actual === 'win' ? 'green' : 'red';

        return `
          <div class="draw-row">
            ${exampleUrns.map(urn => `<div class="draw-cell">
              <div class="ball small" style="background-color:${draw[urn]}"></div>
            </div>`).join('')}
            <div class="draw-cell">
              <div class="result-box" style="background-color:${outcomeColor};"></div>
            </div>
            <div class="draw-cell" style="text-align:center;">${feedback}</div>
          </div>
        `;
      }).join('');

      return `
        <div class="instructions-container">
          <h2>Example Feedback</h2>

          <p>In this example, the winning condition was getting at least one <b>orange</b> ball from urn <b>A</b> or one <b>blue</b> ball from urn <b>B</b>. 
          Put simply, a win required <b>at least one colored ball</b>. So if you drew two grey balls, the result would be a loss.</p>

          <p>Below is some feedback on your answers: <span style="font-size: 20px; color: green;">✓</span> = correct, <span style="font-size: 20px; color: red;">✗</span> = incorrect.
          Please note that in the actual game, you will not receive any feedback after making predictions.</p><br>
        </div>

          <div class="draw-sample-box">
            <div class="draw-table">
              <div class="draw-row header-row">
                ${exampleUrns.map(urn => `<div class="draw-cell header-cell">${urn}</div>`).join('')}
                <div class="draw-cell header-cell"></div>
                <div class="draw-cell header-cell"></div>
              </div>
              ${feedbackRows}
            </div>
          </div>

          <div class="center-button" style="text-align: center; margin-top: 25px;">
            <button class="jspsych-btn" id="continue-from-feedback">Continue</button>
          </div>

          <div class="urn-display-below">${renderUrnSummaryShort()}</div>
        </div>
      `;
    },
    choices: "NO_KEYS",
    on_start: () => jsPsych.getDisplayElement().innerHTML = '',
    on_load: () => {
      const continueBtn = document.getElementById("continue-from-feedback");
      if (continueBtn) {
        continueBtn.onclick = () => {
          jsPsych.finishTrial({});
        };
      }
    },
    data: { questionID: "example_feedback" }
  });
}

// ===================
// PHASE CREATION FUNCTIONS
// ===================
function createObservationPhase(blockNumber, trials, priorTrials = []) {
  return {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: () => {
      const showPriorImmediately = blockNumber > 1;

      return `
        <div class="instructions-container">
          <h2>Block ${blockNumber} Observation</h2>
          <p>In this block, you will observe <b>4 new trials</b>. Your observations from earlier blocks will remain visible on the screen to help you track patterns across the game.</p>
        </div>

        <div class="center-button" style="text-align: center;">
          <p id="remaining-samples">Remaining samples: 4</p>
        </div>

        <h3>Draw:</h3>
        <div id="draw-sample-container" style="${showPriorImmediately ? '' : 'display: none;'}">
          <div class="draw-sample-box">
            <div class="draw-table" id="draw-table">
              <div class="draw-row header-row">
                ${['A', 'B', 'C', 'D'].map(letter => `<div class="draw-cell header-cell">${letter}</div>`).join('')}
                <div class="draw-cell header-cell"></div>
              </div>
              ${showPriorImmediately ? renderObservationHistory(priorTrials) : ''}
            </div>
          </div>

          <div id="feedback-box" style="margin-top:35px; font-size: 1.1em; text-align:center;"></div>
        </div>

        <div class="center-button" style="text-align: center; margin-top: 30px;">
          <button id="draw-btn" class="jspsych-btn">Draw sample</button>
        </div>

        <div class="urn-display-below">${renderUrnSummary()}</div>
      `;
    },
    choices: "NO_KEYS",
    on_load: () => {
      let idx = 0;
      const drawBtn = document.getElementById("draw-btn");
      const drawTable = document.getElementById("draw-table");
      const feedbackBox = document.getElementById("feedback-box");
      const drawContainer = document.getElementById("draw-sample-container");
      const remainingSamples = document.getElementById("remaining-samples");

      if (blockNumber === 1 && priorTrials.length > 0) {
        drawTable.innerHTML += renderObservationHistory(priorTrials);
      }

      drawBtn.onclick = () => {
        if (idx < trials.length) {
          const trial = trials[idx];

          if (idx === 0 && blockNumber === 1) {
            drawContainer.style.display = "block";
          }

          let rowHTML = `<div class="draw-row">`;
          ['A', 'B', 'C', 'D'].forEach(urn => {
            rowHTML += `
              <div class="draw-cell">
                <div class="ball-wrapper">
                  <div class="ball small" style="background-color:${trial.draw[urn]}"></div>
                </div>
              </div>`;
          });
          rowHTML += `<div class="draw-cell">
            <div class="result-box" style="background-color:${trial.result === 'win' ? 'green' : 'red'}"></div>
          </div></div>`;

          drawTable.innerHTML += rowHTML;
          
          feedbackBox.innerHTML = ``;
          
          idx++;
          remainingSamples.textContent = "Remaining samples: " + (trials.length - idx);

          if (idx === trials.length) {
            drawBtn.textContent = "Continue";
            drawBtn.onclick = () => {
              jsPsych.finishTrial({});
            };
          }
        }
      };
    },
    data: { questionID: `observation_${blockNumber}` }
  };
}

function createOutcomePredictionPhase(blockNumber) {
  return {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: () => {
      const allDraws = allTrials.map(t => t.draw);
      const shuffledIndices = Array.from({length: allDraws.length}, (_, i) => i);
      
      for (let i = shuffledIndices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledIndices[i], shuffledIndices[j]] = [shuffledIndices[j], shuffledIndices[i]];
      }
      
      predictionDraws = shuffledIndices.map(i => allDraws[i]);
      predictedOutcomes = Array(predictionDraws.length).fill(null);
      
      // Store both the randomized order of draws AND the corresponding combo_ids
      window.currentBlockOrder = shuffledIndices.map(i => allTrials[i].combo_id);
      window.currentBlockTrialIndices = shuffledIndices; // for internal use

      const cumulativeTrials = allTrials.slice(0, blockNumber * 4);

      return `
        <div class="instructions-container">
          <h2>Block ${blockNumber} Prediction</h2>
         <p>Using what you've learned so far, please predict the outcome (win or loss) for <b>all 16 possible combinations</b> shown below.</p>

         <p>Click the square to the right of each draw to select your prediction. <span class="win"><b>Green</b></span> = a win, <span class="lose"><b>Red</b></span> = a loss, and <b>Blank</b> = no decision made yet.
         You must make a prediction for <b>every draw</b> before continuing.</p>
        </div>

        <div class="inference-container">
          <div class="prediction-left">
            <div class="observation-right">
              <h3>Predict:</h3>
              <div class="draw-sample-box scroll-box">
                <div class="draw-table">
                  <div class="draw-row header-row">
                    ${['A', 'B', 'C', 'D'].map(letter => `
                      <div class="draw-cell header-cell">${letter}</div>
                    `).join('')}
                    <div class="draw-cell header-cell">
                    </div>
                  </div>

                  ${predictionDraws.map((draw, idx) => `
                    <div class="draw-row">
                      ${['A','B','C','D'].map(urn => `
                        <div class="draw-cell">
                          <div class="ball small" style="background-color:${draw[urn]}"></div>
                        </div>
                      `).join('')}
                      <div class="draw-cell">
                        <div 
                          class="result-box outcome-box" 
                          data-index="${idx}" 
                          onclick="cyclePrediction(this)">
                        </div>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>

            <div class="observation-right">
              <h3>Observation history:</h3>
              <div class="draw-sample-box scroll-box">
                <div class="draw-table">
                  <div class="draw-row header-row">
                    ${['A', 'B', 'C', 'D'].map(letter => `
                      <div class="draw-cell header-cell">${letter}</div>
                    `).join('')}
                    <div class="draw-cell header-cell"></div>
                  </div>
                  ${renderObservationHistory(cumulativeTrials)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <p id="error-msg" style="color:red; display:none;">Please make a prediction for all 16 trials.</p>

        <div class="center-button">
          <button class="jspsych-btn" id="submit-predictions">Submit</button>
        </div>

        <div class="urn-display-below">
          ${renderUrnSummary()}
        </div>
      `;
    },
    choices: "NO_KEYS",
    on_load: () => {
      document.getElementById("submit-predictions").onclick = () => {
        const incomplete = predictedOutcomes.some(val => val === null);
        if (incomplete) {
          document.getElementById("error-msg").style.display = 'block';
        } else {
          document.getElementById("error-msg").style.display = 'none';
          jsPsych.finishTrial({
            predictions: predictedOutcomes,
            test_order: JSON.stringify(window.currentBlockOrder)
          });
        }
      };
    },
    on_finish: () => {
      const currentTrialData = jsPsych.data.getLastTrialData().values()[0];
      allOutcomePredictions.push(currentTrialData);
    },
    data: { questionID: `predictions_${blockNumber}` }
  };
}

function createCausalRulePredictionPhase(blockNumber, observedTrials) {
  return {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: () => {
      const draws = predictionDraws;
      const outcomes = predictedOutcomes; 

      const predictionTableRows = draws.map((draw, idx) => {
        const outcome = outcomes[idx];
        let color = outcome === 'win' ? 'green' : outcome === 'loss' ? 'red' : 'white';

        return `
          <div class="draw-row">
            ${['A', 'B', 'C', 'D'].map(urn => `
              <div class="draw-cell">
                <div class="ball small" style="background-color:${draw[urn]}"></div>
              </div>`).join('')}
            <div class="draw-cell">
              <div class="result-box" style="background-color:${color};"></div>
            </div>
          </div>
        `;
      }).join('');

      return `
        <div class="instructions-container">
          <h2>Block ${blockNumber} Inference</h2>
          <p>What were you basing your predictions on? Please <b>describe in your own words</b> what you think the rule for winning is.</p>
        </div>
          
        <div class="inference-container">
          <div class="prediction-left">
            <div class="observation-right">
              <h3>Your Predictions:</h3>
              <div class="draw-sample-box scroll-box">
                <div class="draw-table">
                  <div class="draw-row header-row">
                    ${['A','B','C','D'].map(letter => `<div class="draw-cell header-cell">${letter}</div>`).join('')}
                    <div class="draw-cell header-cell"></div>
                  </div>
                  ${predictionTableRows}
                </div>
              </div>
            </div>

            <div class="observation-right">
              <h3>Describe the winning rule:</h3>
              <div style="margin-top: 20px;">
                <textarea id="inference-input" rows="10" cols="50"></textarea>
                <p id="inference-error" style="color: red; display: none; margin-top: 10px;">Please enter your description before continuing.</p>
                <div style="text-align: center; margin-top: 20px;">
                  <button class="jspsych-btn" id="inference-submit-btn">Submit</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="urn-display-below">${renderUrnSummary()}</div>
      `;
    },
    choices: "NO_KEYS",
    data: { questionID: `inference_${blockNumber}` },
    on_load: () => {
      document.getElementById("inference-submit-btn").onclick = () => {
        const responseText = document.getElementById("inference-input").value.trim();
        if (responseText === "") {
          document.getElementById("inference-error").style.display = "block";
        } else {
          jsPsych.finishTrial({ response: { inference: responseText } });
        }
      };
    }
  };
}

function createFinalRuleInferencePhase(blockNumber, observedTrials) {
  return {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: () => {
      return `
        <div class="instructions-container">
          <h2>Block ${blockNumber} Inference</h2>
          <p>Looking back at all the observations you've seen, what were you basing your understanding on? 
          Please <b>describe in your own words</b> what you think is the rule for winning.</p>
        </div>
        
        <div class="inference-container">
          <div class="prediction-left">
            <div class="observation-right">
              <h3>Observation history:</h3>
              <div class="draw-sample-box scroll-box">
                <div class="draw-table">
                  <div class="draw-row header-row">
                    ${['A', 'B', 'C', 'D'].map(letter => `<div class="draw-cell header-cell">${letter}</div>`).join('')}
                    <div class="draw-cell header-cell"></div>
                  </div>
                  ${renderObservationHistory(observedTrials)}
                </div>
              </div>
            </div>

            <div class="observation-right">
              <h3>Describe the winning rule:</h3>
              <div style="margin-top: 20px;">
                <textarea id="inference-input" rows="10" cols="50"></textarea>
                <p id="inference-error" style="color: red; display: none; margin-top: 10px;">Please enter your description before continuing.</p>
                <div style="text-align: center; margin-top: 20px;">
                  <button class="jspsych-btn" id="inference-submit-btn">Submit</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="urn-display-below">${renderUrnSummary()}</div>
      `;
    },
    choices: "NO_KEYS",
    data: { questionID: `inference_${blockNumber}` },
    on_load: () => {
      document.getElementById("inference-submit-btn").onclick = () => {
        const input = document.getElementById("inference-input").value.trim();
        if (input === "") {
          document.getElementById("inference-error").style.display = "block";
        } else {
          jsPsych.finishTrial({
            response: { inference: input }
          });
        }
      };
    }
  };
}

// ===================
// MAIN EXECUTION
// ===================
function startJsPsych() {
  allTrials = generateRandomTrials();
  explOrder = allTrials.map(trial => trial.combo_id);
  
  const urn_order = ['A', 'B', 'C', 'D'];
  const urn_probs_array = urn_order.map(urn => urnMap[urn].prob);

  jsPsych.data.addProperties({
    subject_id: new_subject_id,
    urn_probs: JSON.stringify(urn_probs_array),
    rule_key: selectedRuleKey,
    condition: 'no_explanation',
    expl_order: JSON.stringify(explOrder)
  });

  const timeline = [];

  // Consent
  timeline.push(consentTrial);

  // Prolific ID
  timeline.push({
    type: jsPsychSurveyText,
    questions: [
      {
        prompt: `<label>Please enter your Prolific ID:</label>`,
        name: "prolific_id",
        required: true
      }
    ],
    data: { questionID: "prolific_entry" }
  });

  // Welcome
  timeline.push({
    type: jsPsychInstructions,
    pages: [
      `
        <div class="instructions-container">
          <h2>Welcome to the experiment!</h2>
          <p>Before you continue, please note that <b>this experiment must be completed on a computer</b>. 
          It is not compatible with mobile phones or tablets.  
          For the best experience and to ensure your responses are saved correctly, 
          please use the <b>Google Chrome</b> browser on your computer.</p>
        </div>
      `,
      `
        <div class="instructions-container">
          <h2>Overview of the game</h2>
          <p>In this experiment, you will play a game of chance involving drawing colored balls from <b>four different urns</b>. 
          An <b>urn</b> is simply a container that holds a mix of balls. Some balls are <b>colored</b> (e.g., orange, blue, purple, or pink), and others are <b>grey</b>.</p>

          <div style="text-align: center; margin: 0 0;">
            <img src="urn-example.png" style="max-width: 400px; height: auto; margin-top: 20px; margin-bottom: 0px;">
          </div>

          <p>On each trial, one ball is drawn at random from each urn. Each trial will produce a result: a <span class="win">win</span> or a <span class="lose">loss</span>.
          A trial is considered a win if the colored balls you draw satisfy a certain rule based on their <b>color, number, position, or some combination of these</b>.  
          If the rule is not satisfied, the trial will result in a loss.</p>
        </div>
      `
    ],
    show_clickable_nav: true,
    data: { questionID: "instructions_welcome" }
  });

  runExampleBlockNoExplanation(jsPsych, timeline);

  // Instructions 
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div class="instructions-container">
        <h2>Ready to start the game!</h2>

        <p>Now you're ready for the full version of the game, which uses <b>four urns</b> instead of two.</p>
        <p>The structure is the same as in the example: you will observe some trials, make predictions, and then explain the rule you think determines a win.</p>

        <p>The full game is divided into <b>four blocks</b>. In each block, you will see <b>four new trials</b>, and these observations will accumulate across blocks. 
        For example, by the end of Block 2, you will have seen 8 observation trials in total, and by the end of Block 3, you will have seen 12.</p>

        <p>Keep in mind that the winning rule is <b>different from the one in the example</b>, but it stays the same throughout the full game.</p><br>

        <div class="center-button" style="text-align: center;">
          <button class="jspsych-btn" id="start-main-task-btn">Continue</button>
        </div>

        <div class="urn-display-below">${renderUrnSummary()}</div>
      </div>
    `,
    choices: "NO_KEYS",
    on_start: () => jsPsych.getDisplayElement().innerHTML = '',
    on_load:() => {
      document.getElementById("start-main-task-btn").onclick = () => {
        jsPsych.finishTrial();
      };
    },
    data: { questionID: "full_instructions" }
  });
  
  // Create 4 blocks of the learning cycle
  for (let block = 1; block <= 4; block++) {
    const startIdx = (block - 1) * 4;
    const endIdx = block * 4;
    const blockTrials = allTrials.slice(startIdx, endIdx);
    const cumulativeTrials = allTrials.slice(0, endIdx);
    
    // Phase 1: Observation 
    timeline.push(createObservationPhase(block, blockTrials, cumulativeTrials.slice(0, startIdx)));
    
    if (block < 4) {
      // Phase 2: Prediction (blocks 1-3)
      timeline.push(createOutcomePredictionPhase(block));

      // Phase 3: Inference (blocks 1-3)
      timeline.push(createCausalRulePredictionPhase(block, cumulativeTrials));
    } else {
      // Block 4: Inference only
      timeline.push(createFinalRuleInferencePhase(block, cumulativeTrials));
    }
  }
  
  // Demographics
  timeline.push(demographicTrial);

  // Save data
  timeline.push({
    type: jsPsychCallFunction,
    async: true,
    func: (done) => {
      jsPsych.data.get().values().forEach(trial => {
        delete trial.stimulus;
      });

      saveDataToServerAsCSV((success) => {
        if (success) {
          jsPsych.getDisplayElement().innerHTML = '';

          jsPsych.run([
            {
              type: jsPsychHtmlButtonResponse,
              stimulus: `
                <div>
                  <h2>Thank you for participating!</h2>
                  <p>Please click the <b>'Finish'</b> button below, or use the code <b>C17I7EC1</b> to confirm your participation on Prolific.</p>
                </div>`,
              choices: ['Finish'],
              on_finish: () => {
                window.location.href = "https://app.prolific.com/submissions/complete?cc=C17I7EC1";
              }
            }
          ]);
        } else {
          alert("There was a problem saving your data. Please check your connection and try again.");
        }
      });
    }
  });

  jsPsych.run(timeline);
}

startJsPsych()