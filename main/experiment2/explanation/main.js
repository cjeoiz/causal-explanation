let assignedData = null;

fetch("assign_explanation.php")
  .then(res => res.json())
  .then(data => {
    assignedData = data;
    runStudy2(assignedData);
  });

function runStudy2(data) {
  const timeline = [];
  const jsPsych = initJsPsych({
    on_finish: () => saveDataToServerAsCSV(jsPsych.data.get().csv(), "study2_results")
  });

  // Consent and Prolific ID
 
  // Instructions
  timeline.push({
    type: jsPsychInstructions,
    pages: [
      "<p>Welcome. You will see draws from 4 urns and be told whether you won or lost. Each trial includes an explanation. Then, you'll predict outcomes for new draws.</p>"
    ],
    show_clickable_nav: true
  });

  // === Observation Phase (random 8 of 16) ===
  const observed = jsPsych.randomization.sampleWithoutReplacement(data.trials, 8);
  for (let i = 0; i < observed.length; i++) {
    timeline.push({
      type: jsPsychHtmlButtonResponse,
      stimulus: renderObservationTrial(observed[i], i + 1, data.urn_probs),
      choices: ["Next"],
      data: {
        phase: "observation",
        trial_index: i + 1,
        draw: observed[i].draw,
        result: observed[i].result,
        explanation: observed[i].explanation
      }
    });
  }

  // === Prediction Phase (all 16 draws) ===
  const predicted = [];
  timeline.push({
    type: jsPsychHtmlButtonResponse,
    stimulus: () => renderPredictionGrid(data.trials, predicted, data.urn_probs),
    choices: ["Submit Predictions"],
    on_finish: () => {
      jsPsych.data.write({
        phase: "prediction",
        predictions: predicted
      });
    }
  });

  // === Survey ===
  timeline.push({
    type: jsPsychSurveyText,
    questions: [
      { prompt: "What do you think the rule for winning was?", name: "rule_guess" },
      { prompt: "Did the explanations help you infer the rule? Why or why not?", name: "feedback" }
    ]
  });

  jsPsych.data.addProperties({
    assigned_from: data.participant_id,
    assigned_rule: data.rule
  });

  jsPsych.run(timeline);
}

// === Render Observation Trial ===
function renderObservationTrial(trial, idx, urn_probs) {
  const balls = Object.entries(trial.draw).map(([urn, color]) => {
    return `<div class='urn'><div class='ball' style='background:${color}'></div><div>${urn}</div></div>`;
  }).join('');

  const explanation = trial.explanation && trial.explanation.length > 0
    ? `You <b style='color:${trial.result === "win" ? "green" : "red"}'>${trial.result}</b> because you drew a colored ball from ${trial.explanation.map(u => "urn " + u).join(" and ")}.`
    : `You <b style='color:${trial.result === "win" ? "green" : "red"}'>${trial.result}</b>.`;

  return `
    <h3>Observation Trial ${idx}</h3>
    <div class='urn-row'>${balls}</div>
    <p>${explanation}</p>
    <h4>Urns:</h4>
    ${renderStaticUrns(urn_probs)}
  `;
}

// === Render Prediction Grid ===
function renderPredictionGrid(trials, predictions, urn_probs) {
  return `
    <h3>Prediction Phase</h3>
    <p>Click the outcome box for each row to toggle your prediction: ✅ win, ❌ loss, ❓ unset.</p>
    <div class='prediction-grid'>
      ${trials.map((trial, idx) => {
        const draw = Object.entries(trial.draw).map(([urn, color]) => `<div class='ball' style='background:${color}'></div>`).join('');
        return `<div class='prediction-row' data-idx='${idx}'>
          ${draw}
          <div class='prediction-box' data-state='unset' onclick='togglePrediction(this, ${idx})'>❓</div>
        </div>`;
      }).join('')}
    </div>
    <h4>Urns:</h4>
    ${renderStaticUrns(urn_probs)}
  `;
}

// === Toggle Outcome Prediction ===
function togglePrediction(box, index) {
  const states = ['unset', 'win', 'loss'];
  const symbols = ['❓', '✅', '❌'];
  const bg = ['lightgray', 'green', 'red'];

  let current = box.getAttribute('data-state');
  let next = states[(states.indexOf(current) + 1) % 3];

  box.setAttribute('data-state', next);
  box.innerText = symbols[states.indexOf(next)];
  box.style.backgroundColor = bg[states.indexOf(next)];

  const row = box.parentElement;
  const idx = parseInt(row.getAttribute('data-idx'));
  window.predicted = window.predicted || [];
  window.predicted[idx] = next;
}

// === Render Static Urns with Probabilities ===
function renderStaticUrns(urn_probs) {
  return `<div class='urn-row'>
    ${Object.entries(urn_probs).map(([urn, prob]) => {
      const color = urnColorFromProb(urn, prob);
      const balls = Array(5).fill(0).map(() => `<div class='ball' style='background:${color}'></div>`).join('');
      return `<div class='urn'><div class='urn-label'>${urn}</div>${balls}</div>`;
    }).join('')}
  </div>`;
}

function urnColorFromProb(urn, prob) {
  if (!assignedData || !assignedData.urn_probs) return "lightgrey";
  const urns = Object.keys(assignedData.urn_probs);
  const colorMap = {};
  const colors = ["orange", "blue", "hotpink", "purple"];
  urns.forEach((u, i) => {
    colorMap[u] = colors[i];
  });
  return colorMap[urn] || "lightgrey";
}
