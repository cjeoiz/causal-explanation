// ===================
// INITIAL SETUP
// ===================
const jsPsych = initJsPsych({
  display_element: 'jspsych-target'
});

const new_subject_id = 'subj_' + Math.random().toString(36).substring(2, 10);

let study1Participants = [];
let assignedParticipant = null;
let allTrials = [];
let currentBlock = 0;
let predictionDraws = [];
let predictedOutcomes = Array(16).fill(null);
let allCausalRulePredictions = [];
let allOutcomePredictions = [];
let allRandomizedOrders = []; 
let blockOrdersRecorded = new Set(); 

// ===================
// LOAD DATA AND START
// ===================
fetch('study1_explanations.json')
  .then(res => res.json())
  .then(data => {
    study1Participants = data;
    assignParticipant();
    startJsPsych();
  });

function getSubjectIDFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get('subject_id');
}

function assignParticipant() {
  const subjectID = getSubjectIDFromURL();

  if (!subjectID) {
    alert("Missing subject ID in URL. Please make sure to access the study via the correct link.");
    throw new Error("Missing subject ID.");
  }

  assignedParticipant = study1Participants.find(p => p.participant_id === subjectID);

  if (!assignedParticipant) {
    alert("Subject ID not found in dataset.");
    throw new Error("Subject ID not found.");
  }

  allTrials = assignedParticipant.trials.slice(0, 16);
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
// HELPER FUNCTIONS
// ===================

function generateExplanationText(draw, explanationUrns, outcome) {
  const outcomeText = outcome === "win"
    ? '<span class="win"><b>won</b></span>'
    : '<span class="lose"><b>lost</b></span>';

  const colorGroups = { colored: [], grey: [] };

  explanationUrns.forEach(urn => {
    const color = (draw[urn] && draw[urn].toLowerCase() === 'lightgrey') ? 'grey' : 'colored';
    colorGroups[color].push(urn);
  });

  function formatUrnList(urns) {
    const copy = [...urns];
    if (copy.length > 2) {
      const last = copy.pop();
      return copy.join(', ') + ' and ' + last;
    } else if (copy.length === 2) {
      return copy.join(' and ');
    } else {
      return copy[0];
    }
  }

  const phrases = [];
  if (colorGroups.colored.length > 0) {
    const list = formatUrnList(colorGroups.colored);
    const prefix = colorGroups.colored.length > 1 ? 'urns' : 'urn';
    phrases.push(`a <span class="colored-word">colored</span> ball from <b>${prefix} ${list}</b>`);
  }
  if (colorGroups.grey.length > 0) {
    const list = formatUrnList(colorGroups.grey);
    const prefix = colorGroups.grey.length > 1 ? 'urns' : 'urn';
    phrases.push(`a <span class="grey-word">grey</span> ball from <b>${prefix} ${list}</b>`);
  }

  return `Here, you ${outcomeText} because you drew ${phrases.join(', ')}<b>!</b>`;
}

function generateAllDraws() {
  const options = {
    A: ["orange", "lightgrey"],
    B: ["blue", "lightgrey"],
    C: ["purple", "lightgrey"],
    D: ["hotpink", "lightgrey"]
  };
  const all = [];
  for (const A of options.A)
    for (const B of options.B)
      for (const C of options.C)
        for (const D of options.D)
          all.push({ A, B, C, D });
  return all;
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
// RENDERING FUNCTIONS
// ===================

function renderUrnSummary(participant) {
  const urns = ['A', 'B', 'C', 'D'];
  const colorMap = { A: 'orange', B: 'blue', C: 'purple', D: 'hotpink' };
  const labelMap = { A: 'orange', B: 'blue', C: 'purple', D: 'pink' };

  return '<div class="urn-display">' + urns.map(urn => {
    const pColored = participant.urn_probs?.[urn];
    const totalBalls = 20;
    const coloredCount = typeof pColored === 'number' ? Math.round(pColored * totalBalls) : 0;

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

function renderPredictionGrid(draws) {
  return draws.map((draw, idx) => {
    return `<div class="draw-row" style="display: flex; border-bottom: 1px solid #eee;">
      ${['A','B','C','D'].map(urn => `<div class="draw-cell" style="flex: 1; padding: 8px; text-align: center; border-right: 1px solid #eee;">
        <div class="ball small" style="background-color:${draw[urn]}; width: 20px; height: 20px; border-radius: 50%; display: inline-block;"></div>
      </div>`).join('')}
      <div class="draw-cell" style="flex: 1; padding: 8px; text-align: center;">
        <div class="result-box outcome-box" data-index="${idx}" onclick="cyclePrediction(this)" style="width: 60px; height: 30px; border: 2px solid #ccc; background-color: white; cursor: pointer; display: inline-block; border-radius: 4px; line-height: 26px; font-size: 12px;"></div>
      </div>
    </div>`;
  }).join('');
}

function renderObservationHistory(trials) {
  return trials.map(trial => {
    return `<div class="draw-row">
      ${['A', 'B', 'C', 'D'].map(urn => {
        const isExplained = trial.explanation.includes(urn);
        const wrapperClass = isExplained ? 'explained-wrapper' : 'ball-wrapper';
        return `<div class="draw-cell">
          <div class="${wrapperClass}">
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
// TIMELINE LOGIC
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

        <div class="urn-display-below">${renderUrnSummary(assignedParticipant)}</div>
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
            const wrapper = trial.explanation.includes(urn) ? 'explained-wrapper' : 'ball-wrapper';
            rowHTML += `
              <div class="draw-cell">
                <div class="${wrapper}">
                  <div class="ball small" style="background-color:${trial.draw[urn]}"></div>
                </div>
              </div>`;
          });
          rowHTML += `<div class="draw-cell">
            <div class="result-box" style="background-color:${trial.result === 'win' ? 'green' : 'red'}"></div>
          </div></div>`;

          drawTable.innerHTML += rowHTML;
          feedbackBox.innerHTML = `<p>${generateExplanationText(trial.draw, trial.explanation, trial.result)}</p>`;
          
          idx++;
          remainingSamples.textContent = "Remaining samples: " + (trials.length - idx);

          if (idx === trials.length) {
            drawBtn.textContent = "Continue";
            drawBtn.onclick = () => {
              jsPsych.finishTrial({
                explanation_given: JSON.stringify(trials.map(t => t.explanation))
              });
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
      const allDraws = assignedParticipant.trials.map(t => t.draw);
      const shuffledIndices = Array.from({length: allDraws.length}, (_, i) => i);
      
      for (let i = shuffledIndices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledIndices[i], shuffledIndices[j]] = [shuffledIndices[j], shuffledIndices[i]];
      }
      
      predictionDraws = shuffledIndices.map(i => allDraws[i]);
      predictedOutcomes = Array(predictionDraws.length).fill(null);
      
      window.currentBlockOrder = shuffledIndices.map(i =>
        assignedParticipant.trials[i].combo_id
      );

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
          ${assignedParticipant ? renderUrnSummary(assignedParticipant) : '<p>Loading urns...</p>'}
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
      currentTrialData.test_order = JSON.stringify(window.currentBlockOrder);
      
      allOutcomePredictions.push({
      });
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

        <div class="urn-display-below">${renderUrnSummary(assignedParticipant)}</div>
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

        <div class="urn-display-below">${renderUrnSummary(assignedParticipant)}</div>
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

function startJsPsych() {
  const expl_order = JSON.stringify(assignedParticipant.trials.map(t => t.combo_id));
  const urn_order = ['A', 'B', 'C', 'D'];
  const urn_probs_array = urn_order.map(urn => assignedParticipant?.urn_probs?.[urn] ?? null);

  jsPsych.data.addProperties({
    subject_id: new_subject_id,
    urn_probs: JSON.stringify(urn_probs_array),
    rule_key: assignedParticipant?.rule || 'unknown',
    expl_order: expl_order
  });

  const timeline = [];

  // Consent
  timeline.push(consentTrial);

  // Prolific ID
  timeline.push({
    type: jsPsychSurveyText,
    questions: [
      {
        prompt: `
          <label>Please enter your Prolific ID:</label>
      `,
        name: "prolific_id",
        required: true
        }
      ],
       data: { questionID: "prolific_entry" },
       on_finish: function(data) {
        data.response.yoked_id = assignedParticipant?.participant_id || 'unknown';
      }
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

  runExampleBlock(jsPsych, timeline);

  // Instructions
  timeline.push({
    type: jsPsychHtmlKeyboardResponse,
    stimulus: `
      <div class="instructions-container">
        <h2>Ready to start the game!</h2>

        <p>Now you’re ready for the full version of the game, which uses <b>four urns</b> instead of two.</p>
        <p>The structure is the same as in the example: you will observe some trials, make predictions, and then explain the rule you think determines a win.</p>

        <p>The full game is divided into <b>four blocks</b>. In each block, you will see <b>four new trials</b>, and these observations will accumulate across blocks. 
        For example, by the end of Block 2, you will have seen 8 observation trials in total, and by the end of Block 3, you will have seen 12.</p>

        <p>Keep in mind that the winning rule is <b>different from the one in the example</b>, but it stays the same throughout the full game.</p>

        <div class="center-button" style="text-align: center;">
          <button class="jspsych-btn" id="start-main-task-btn">Continue</button>
        </div>

        <div class="urn-display-below">${renderUrnSummary(assignedParticipant)}</div>
      </div>
    `,
    choices: "NO_KEYS",
    on_start: () => jsPsych.getDisplayElement().innerHTML = '',
    on_load:() => {
      document.getElementById("start-main-task-btn").onclick = () => {
        jsPsych.finishTrial();
      };
    },
    data: { questionID: "full_instructions" },
    on_finish: function(data) {}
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

  // Final summary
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