function runExampleBlock(jsPsych, timeline) {
  const exampleUrns = ['A', 'B'];
  const exampleParticipant = {
    urn_probs: { A: 0.9, B: 0.4 }
  };
  const exampleDraws = [
    { draw: { A: 'orange', B: 'lightgrey' }, result: 'win', explanation: ['A'] },
    { draw: { A: 'lightgrey', B: 'blue' }, result: 'win', explanation: ['B'] }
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
      const pColored = exampleParticipant.urn_probs?.[urn];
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

  function generateExplanationText(draw, explanationUrns, result) {
    const outcomeText = result === "win" ? '<span class="win"><b>won</b></span>' : '<span class="lose"><b>lost</b></span>';
    const colorGroups = { colored: [], grey: [] };
    explanationUrns.forEach(urn => {
      const color = draw[urn].toLowerCase() === 'lightgrey' ? 'grey' : 'colored';
      colorGroups[color].push(urn);
    });

    function formatList(urns) {
      return urns.length === 2 ? `${urns[0]} and ${urns[1]}` : urns[0];
    }

    const parts = [];
    if (colorGroups.colored.length) {
      parts.push(`a <span class="colored-word">colored</span> ball from <b>urn${colorGroups.colored.length > 1 ? 's' : ''} ${formatList(colorGroups.colored)}</b>`);
    }
    if (colorGroups.grey.length) {
      parts.push(`a <span class="grey-word">grey</span> ball from <b>urn${colorGroups.grey.length > 1 ? 's' : ''} ${formatList(colorGroups.grey)}</b>`);
    }

    return `Here, you ${outcomeText} because you drew ${parts.join(', ')}<b>!</b>`;
  }

  function renderExampleObservationHistory(trials) {
    return trials.map(trial => {
      return `<div class="draw-row">
        ${exampleUrns.map(urn => {
          const isExplained = trial.explanation.includes(urn);
          return `<div class="draw-cell">
            <div class="${isExplained ? 'explained-wrapper' : 'ball-wrapper'}">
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
      After each draw, you will be told whether the outcome was a win or a loss, along with a short explanation pointing to which urn contributed to the outcome. 
      The contributing urn will be highlighted with a <b>dotted frame</b>.</p><br>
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
          const { draw, result, explanation } = trial;

          let rowHTML = `<div class="draw-row">`;
          exampleUrns.forEach(urn => {
            const isExplained = explanation.includes(urn);
            const wrapper = isExplained ? 'explained-wrapper' : 'ball-wrapper';
            rowHTML += `<div class="draw-cell"><div class="${wrapper}">
              <div class="ball small" style="background-color:${draw[urn]}"></div>
            </div></div>`;
          });
          rowHTML += `<div class="draw-cell"><div class="result-box" style="background-color:${result === 'win' ? 'green' : 'red'}"></div></div></div>`;

          drawTable.innerHTML += rowHTML;
          feedbackBox.innerHTML = `<p>${generateExplanationText(draw, explanation, result)}</p>`;
        
          if (drawIndex === 0) {
            drawTableContainer.style.display = "block"; 
          }
        
          drawIndex++;
          remaining.textContent = "Remaining samples: " + (exampleDraws.length - drawIndex);

          if (drawIndex === 1 && textDiv) {
            textDiv.innerHTML = `
            <p>In this first trial, you draw an <b>orange</b> ball from urn <b>A</b> and a <b>grey</b> ball from urn <b>B</b>. 
            This trial results in a <b>win</b>, indicated by the green square to the right of the draw (for a loss, you'd see a red square).</p>

            <p>Below the observation table, you can see that the explanation shows urn <b>A</b> was responsible for this win. 
            This explanation is provided by someone who knows the rule that determines wins and losses.</p><br>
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
              jsPsych.finishTrial({
                explanation_given: JSON.stringify(exampleDraws.map(d => d.explanation))
              });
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
          jsPsych.finishTrial({
          });
        };
      }
    },
    data: { questionID: "example_feedback" }
  });
}