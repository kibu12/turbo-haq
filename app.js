/* ═══════════════════════════════════════════
   AI-LOS — Autonomous Processing Engine
   ═══════════════════════════════════════════ */

(() => {
  'use strict';

  // ── DOM refs ──
  const $ = id => document.getElementById(id);
  const inputEmail    = $('inputEmail');
  const inputTasks    = $('inputTasks');
  const inputGoals    = $('inputGoals');
  const inputMeetings = $('inputMeetings');
  const btnRun        = $('btnRun');
  const btnDemo       = $('btnDemo');
  const emptyState    = $('emptyState');
  const results       = $('results');
  const loadingOverlay = $('loadingOverlay');
  const loaderPhase   = $('loaderPhase');
  const phaseBar      = $('phaseBar');

  const outOverview   = $('outOverview');
  const outTasks      = $('outTasks');
  const outPriority   = $('outPriority');
  const outEmail      = $('outEmail');
  const outSchedule   = $('outSchedule');
  const outAction     = $('outAction');
  const outRecs       = $('outRecs');

  // ═══════════════════════════════════════════
  // DEMO DATA
  // ═══════════════════════════════════════════
  const DEMO = {
    email: `From: manager@company.com\nSubject: Project Report Deadline\n\nHi,\n\nPlease submit the project report by tomorrow 5 PM. Make sure to include the Q4 analytics and the revised budget projections.\n\nAlso, can you send me the updated client presentation slides before the team meeting?\n\nBest regards,\nSarah\n\n---\n\nFrom: hr@company.com\nSubject: Mandatory Training Session\n\nDear Team,\n\nReminder: There is a mandatory compliance training session on Wednesday at 2 PM. Please register on the HR portal.\n\nThanks,\nHR Department`,

    tasks: `1. Prepare AI presentation for Friday demo - Due: Friday\n2. Complete quarterly report with analytics - Due: Tomorrow 5 PM\n3. Review pull requests on GitHub - Due: Today\n4. Update project documentation - Due: Next week\n5. Schedule one-on-one meetings with team members - Due: This week\n6. Research new ML frameworks for upcoming project - Due: Next month`,

    goals: `Short-term:\n- Improve machine learning skills (complete advanced course by end of month)\n- Get promoted to Senior Engineer by Q2\n\nLong-term:\n- Build expertise in AI/ML product development\n- Lead a cross-functional team on a flagship project\n- Publish research paper on applied ML`,

    meetings: `Team Standup Notes (Today):\n- Product launch moved to next Monday\n- Backend API needs load testing before release\n- Design team will deliver final UI assets by Thursday\n- Need to coordinate with marketing for launch materials\n\nOne-on-One with Manager:\n- Positive performance review feedback\n- Discuss promotion timeline\n- Take ownership of the new ML pipeline project`
  };

  // ═══════════════════════════════════════════
  // PHASE 1: INTENT ANALYSIS
  // ═══════════════════════════════════════════
  function analyzeIntents(email, tasks, goals, meetings) {
    const inputs = { email, tasks, goals, meetings };
    const analysis = {
      emailCount: (email.match(/(?:^|\n)(?:From:|Subject:)/gi) || []).length / 2 || (email.trim() ? 1 : 0),
      taskCount: tasks.split('\n').filter(l => l.trim()).length,
      goalCount: goals.split('\n').filter(l => l.trim() && !l.match(/^(short|long)/i)).length,
      meetingTopics: meetings.split('\n').filter(l => l.trim().startsWith('-')).length,
      urgencySignals: 0,
      categories: []
    };

    const urgencyWords = /urgent|asap|immediately|deadline|tomorrow|today|critical|mandatory|must|important/gi;
    const allText = Object.values(inputs).join(' ');
    const urgencyMatches = allText.match(urgencyWords);
    analysis.urgencySignals = urgencyMatches ? urgencyMatches.length : 0;

    if (email.trim()) analysis.categories.push('Communication');
    if (tasks.trim()) analysis.categories.push('Task Management');
    if (goals.trim()) analysis.categories.push('Goal Planning');
    if (meetings.trim()) analysis.categories.push('Meeting Actions');

    return analysis;
  }

  // ═══════════════════════════════════════════
  // PHASE 2: TASK EXTRACTION
  // ═══════════════════════════════════════════
  function extractTasks(email, tasks, goals, meetings) {
    const extracted = [];
    let id = 1;

    // From task input — each line
    tasks.split('\n').forEach(line => {
      line = line.replace(/^\d+[\.\)]\s*/, '').trim();
      if (!line) return;
      const deadlineMatch = line.match(/(?:due|by|deadline|before)[:\s]*(.*)/i);
      extracted.push({
        id: id++,
        text: line.replace(/\s*[-–—]\s*(?:due|by|deadline).*$/i, '').trim(),
        source: 'Task Input',
        deadline: deadlineMatch ? deadlineMatch[1].trim() : null
      });
    });

    // From emails — action verbs
    const emailActions = email.match(/(?:please|kindly|need to|must|should|can you|could you)\s+[^.\n]+/gi) || [];
    emailActions.forEach(action => {
      const clean = action.replace(/^(?:please|kindly|need to|must|should|can you|could you)\s+/i, '').trim();
      if (clean.length > 10) {
        const deadlineMatch = action.match(/by\s+(tomorrow|today|monday|tuesday|wednesday|thursday|friday|next\s+\w+|\d+\s*(?:pm|am))/i);
        extracted.push({
          id: id++,
          text: clean.charAt(0).toUpperCase() + clean.slice(1),
          source: 'Email',
          deadline: deadlineMatch ? deadlineMatch[1] : null
        });
      }
    });

    // From meetings — action items (lines starting with -)
    meetings.split('\n').forEach(line => {
      line = line.replace(/^\s*[-•*]\s*/, '').trim();
      if (!line || line.match(/^(team|one-on-one|meeting|standup|notes)/i)) return;
      if (line.match(/(need|must|should|will|deliver|coordinate|take|discuss|moved|launch)/i)) {
        const deadlineMatch = line.match(/by\s+(thursday|friday|monday|tomorrow|next\s+\w+)/i);
        extracted.push({
          id: id++,
          text: line,
          source: 'Meeting Notes',
          deadline: deadlineMatch ? deadlineMatch[1] : null
        });
      }
    });

    // From goals — actionable items
    goals.split('\n').forEach(line => {
      line = line.replace(/^\s*[-•*]\s*/, '').trim();
      if (!line || line.match(/^(short|long)/i)) return;
      if (line.length > 10) {
        const deadlineMatch = line.match(/by\s+(end\s+of\s+\w+|Q[1-4]|\w+day)/i);
        extracted.push({
          id: id++,
          text: line,
          source: 'Goals',
          deadline: deadlineMatch ? deadlineMatch[1] : null
        });
      }
    });

    return extracted;
  }

  // ═══════════════════════════════════════════
  // PHASE 3: PRIORITY ENGINE
  // ═══════════════════════════════════════════
  function assignPriorities(taskList) {
    const now = new Date();

    return taskList.map(task => {
      let score = 50; // base

      // Deadline proximity
      if (task.deadline) {
        const dl = task.deadline.toLowerCase();
        if (dl.match(/today|now|asap|immediately/)) score += 40;
        else if (dl.match(/tomorrow|5\s*pm/)) score += 30;
        else if (dl.match(/this\s+week|friday|thursday/)) score += 20;
        else if (dl.match(/next\s+week|monday/)) score += 10;
        else if (dl.match(/next\s+month|q[1-4]/)) score += 0;
      }

      // Importance keywords
      const text = task.text.toLowerCase();
      if (text.match(/report|submit|deadline|presentation|launch|release/)) score += 15;
      if (text.match(/mandatory|compliance|critical|urgent/)) score += 20;
      if (text.match(/review|update|check/)) score += 5;
      if (text.match(/research|learn|explore|read/)) score -= 5;

      // Impact keywords
      if (text.match(/client|customer|manager|team|stakeholder/)) score += 10;
      if (text.match(/promotion|career|lead|ownership/)) score += 8;

      // Source weight
      if (task.source === 'Email') score += 5;
      if (task.source === 'Meeting Notes') score += 3;

      // Assign level
      let priority;
      if (score >= 80) priority = 'Critical';
      else if (score >= 65) priority = 'High';
      else if (score >= 45) priority = 'Medium';
      else priority = 'Low';

      return { ...task, score, priority };
    }).sort((a, b) => b.score - a.score);
  }

  // ═══════════════════════════════════════════
  // PHASE 4: EMAIL AUTOMATION
  // ═══════════════════════════════════════════
  function generateEmailReplies(emailText) {
    // Split emails by --- or From:
    const emails = emailText.split(/(?=From:)/i).filter(e => e.trim());
    if (!emails.length && emailText.trim()) emails.push(emailText);

    return emails.map((rawEmail, idx) => {
      const subjectMatch = rawEmail.match(/Subject:\s*(.+)/i);
      const fromMatch = rawEmail.match(/From:\s*(.+)/i);
      const subject = subjectMatch ? subjectMatch[1].trim() : `Email ${idx + 1}`;
      const from = fromMatch ? fromMatch[1].trim() : 'Sender';
      const body = rawEmail.replace(/From:.*\n/i, '').replace(/Subject:.*\n/i, '').trim();

      // Detect intent
      let intent = 'informational';
      if (body.match(/please|kindly|can you|could you|need you to|submit|send/i)) intent = 'action-request';
      if (body.match(/reminder|don't forget|mandatory/i)) intent = 'reminder';
      if (body.match(/meeting|schedule|call|discuss/i)) intent = 'meeting-related';

      // Generate reply
      let reply = '';
      const senderName = from.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

      switch (intent) {
        case 'action-request':
          reply = `Dear ${senderName},\n\nThank you for your email. I acknowledge the request and will ensure it is completed within the specified timeline.\n\nI will prioritize this and keep you updated on the progress. Please let me know if there are any additional requirements.\n\nBest regards`;
          break;
        case 'reminder':
          reply = `Dear ${senderName},\n\nThank you for the reminder. I have noted this and added it to my schedule.\n\nI will complete the required action and confirm once done.\n\nBest regards`;
          break;
        case 'meeting-related':
          reply = `Dear ${senderName},\n\nThank you for the meeting details. I have blocked the time on my calendar and will be prepared with the required materials.\n\nLooking forward to the discussion.\n\nBest regards`;
          break;
        default:
          reply = `Dear ${senderName},\n\nThank you for this information. I have reviewed the details and will take the necessary follow-up actions.\n\nPlease let me know if you need anything further.\n\nBest regards`;
      }

      return { subject, from, intent, reply };
    });
  }

  // ═══════════════════════════════════════════
  // PHASE 5: SCHEDULE OPTIMIZATION
  // ═══════════════════════════════════════════
  function optimizeSchedule(prioritizedTasks) {
    const schedule = [];
    let hour = 9;
    let minute = 0;

    const fmt = (h, m) => {
      const period = h >= 12 ? 'PM' : 'AM';
      const hh = h > 12 ? h - 12 : h;
      return `${hh}:${m.toString().padStart(2, '0')} ${period}`;
    };

    const addBlock = (label, duration, type, priority) => {
      const start = fmt(hour, minute);
      minute += duration;
      while (minute >= 60) { hour++; minute -= 60; }
      const end = fmt(hour, minute);
      schedule.push({ time: `${start} — ${end}`, label, type, priority });
    };

    // Morning routine
    addBlock('Morning Review & Planning', 30, 'planning', null);

    // Critical & High tasks first (Deep Work)
    const critical = prioritizedTasks.filter(t => t.priority === 'Critical');
    const high = prioritizedTasks.filter(t => t.priority === 'High');
    const medium = prioritizedTasks.filter(t => t.priority === 'Medium');
    const low = prioritizedTasks.filter(t => t.priority === 'Low');

    critical.forEach(task => {
      addBlock(task.text, 60, 'deep-work', 'Critical');
    });

    if (critical.length > 0) {
      addBlock('Break & Recharge', 15, 'break', null);
    }

    high.forEach(task => {
      addBlock(task.text, 50, 'deep-work', 'High');
    });

    // Lunch
    if (hour < 13) {
      const lunchWait = (12 - hour) * 60 + (30 - minute);
      if (lunchWait > 0 && lunchWait < 120) {
        hour = 12; minute = 30;
      }
    }
    addBlock('Lunch Break', 45, 'break', null);

    // Afternoon: medium tasks
    addBlock('Email Responses & Communication', 30, 'admin', null);

    medium.forEach(task => {
      addBlock(task.text, 40, 'focused', 'Medium');
    });

    if (medium.length > 0) {
      addBlock('Break & Stretch', 10, 'break', null);
    }

    // Low priority / catch-up
    low.forEach(task => {
      if (hour < 17) {
        addBlock(task.text, 30, 'light', 'Low');
      }
    });

    // End of day
    if (hour < 18) {
      addBlock('End-of-Day Review & Tomorrow Planning', 20, 'planning', null);
    }

    return schedule;
  }

  // ═══════════════════════════════════════════
  // PHASE 6: DECISION ENGINE
  // ═══════════════════════════════════════════
  function decideNextAction(prioritizedTasks) {
    if (!prioritizedTasks.length) {
      return {
        action: 'No tasks identified',
        reason: 'No actionable items were extracted from the provided inputs.',
        deferrable: [],
        recommendation: 'Add more detailed inputs for better analysis.'
      };
    }

    const top = prioritizedTasks[0];
    const deferrable = prioritizedTasks
      .filter(t => t.priority === 'Low' || t.priority === 'Medium')
      .slice(0, 4);

    let reason = '';
    if (top.priority === 'Critical') {
      reason = `This task has the highest urgency score (${top.score}) due to `;
      const reasons = [];
      if (top.deadline) reasons.push(`an imminent deadline (${top.deadline})`);
      if (top.text.match(/report|submit|presentation|launch/i)) reasons.push('its high business impact');
      if (top.source === 'Email') reasons.push('it being a direct request');
      reason += reasons.length ? reasons.join(' and ') : 'its overall importance';
      reason += '. Address this immediately to avoid delays.';
    } else {
      reason = `This is your highest-priority item with a score of ${top.score}. Completing it first will maximize your productivity.`;
    }

    return {
      action: top.text,
      reason,
      priority: top.priority,
      source: top.source,
      deferrable: deferrable.map(t => t.text),
      recommendation: `Focus on "${top.text}" for the next 60–90 minutes without interruptions.`
    };
  }

  // ═══════════════════════════════════════════
  // PHASE 7: PRODUCTIVITY RECOMMENDATIONS
  // ═══════════════════════════════════════════
  function generateRecommendations(analysis, prioritizedTasks, decision) {
    const recs = [];

    // Time management
    if (analysis.urgencySignals > 3) {
      recs.push({
        icon: '⚡',
        title: 'High Urgency Detected',
        desc: `${analysis.urgencySignals} urgency signals found across inputs. Consider blocking 2 hours of uninterrupted deep work this morning for critical tasks.`
      });
    }

    // Task overload
    if (prioritizedTasks.length > 8) {
      recs.push({
        icon: '🎯',
        title: 'Reduce Task Overload',
        desc: `You have ${prioritizedTasks.length} tasks. Consider delegating or deferring ${prioritizedTasks.filter(t => t.priority === 'Low').length} low-priority items to maintain focus on high-impact work.`
      });
    }

    // Goal alignment
    recs.push({
      icon: '🧭',
      title: 'Align Tasks with Goals',
      desc: 'Review your task list against your stated goals. Eliminate or deprioritize tasks that don\'t contribute to your short-term or long-term objectives.'
    });

    // Email efficiency
    if (analysis.emailCount > 0) {
      recs.push({
        icon: '📧',
        title: 'Batch Email Processing',
        desc: 'Process all emails in a single 30-minute block instead of checking continuously. This preserves deep focus time and reduces context switching.'
      });
    }

    // Deep work
    recs.push({
      icon: '🧠',
      title: 'Optimize Deep Work Windows',
      desc: 'Schedule your most cognitively demanding tasks (Critical & High priority) during your peak energy hours, typically 9–11 AM. Use the Pomodoro technique for sustained focus.'
    });

    // Meeting optimization
    if (analysis.meetingTopics > 3) {
      recs.push({
        icon: '🗓️',
        title: 'Consolidate Meeting Actions',
        desc: `${analysis.meetingTopics} action items from meetings detected. Create a dedicated follow-up block to address all meeting commitments together.`
      });
    }

    // Weekly review
    recs.push({
      icon: '📊',
      title: 'Weekly Review Habit',
      desc: 'Schedule a 30-minute weekly review to assess goal progress, clear completed tasks, and plan the upcoming week. This compounds productivity gains over time.'
    });

    // Energy management
    recs.push({
      icon: '🔋',
      title: 'Energy-Based Scheduling',
      desc: 'Match task difficulty to your energy levels: creative work in the morning, administrative tasks post-lunch, and strategic planning in the late afternoon.'
    });

    return recs;
  }

  // ═══════════════════════════════════════════
  // RENDER FUNCTIONS
  // ═══════════════════════════════════════════

  function renderOverview(analysis, taskCount) {
    const catText = analysis.categories.join(', ');
    outOverview.innerHTML = `
      <p class="overview-text">
        AI-LOS has analyzed your inputs across <strong>${analysis.categories.length} categories</strong> (${catText}).
        A total of <strong>${taskCount} actionable items</strong> have been extracted and prioritized.
        ${analysis.urgencySignals > 0
          ? `<strong>${analysis.urgencySignals} urgency signals</strong> detected — immediate attention recommended.`
          : 'No critical urgency signals detected.'}
      </p>
      <div class="overview-stats">
        <div class="stat-chip"><span class="stat-val">${analysis.emailCount}</span><span class="stat-label">Emails</span></div>
        <div class="stat-chip"><span class="stat-val">${analysis.taskCount}</span><span class="stat-label">Tasks</span></div>
        <div class="stat-chip"><span class="stat-val">${analysis.goalCount}</span><span class="stat-label">Goals</span></div>
        <div class="stat-chip"><span class="stat-val">${analysis.meetingTopics}</span><span class="stat-label">Meeting Items</span></div>
        <div class="stat-chip"><span class="stat-val">${analysis.urgencySignals}</span><span class="stat-label">Urgency Signals</span></div>
      </div>
    `;
  }

  function renderExtractedTasks(tasks) {
    const colors = { 'Task Input': '#7c4dff', 'Email': '#29b6f6', 'Meeting Notes': '#00e676', 'Goals': '#ffab40' };
    outTasks.innerHTML = tasks.map(t => `
      <div class="task-item">
        <div class="task-bullet" style="background:${colors[t.source] || '#546e7a'}"></div>
        <div>
          <div style="color:var(--text);font-weight:500;">${t.text}</div>
          <div style="font-size:0.72rem;color:var(--text-muted);margin-top:2px;">
            Source: ${t.source}${t.deadline ? ` · Deadline: <span style="color:var(--accent)">${t.deadline}</span>` : ''}
          </div>
        </div>
      </div>
    `).join('');
  }

  function renderPriorityMatrix(tasks) {
    const groups = { Critical: [], High: [], Medium: [], Low: [] };
    tasks.forEach(t => groups[t.priority].push(t));
    const colors = { Critical: 'var(--critical)', High: 'var(--high)', Medium: 'var(--medium)', Low: 'var(--low)' };

    outPriority.innerHTML = `
      <div class="priority-grid">
        ${Object.entries(groups).map(([level, items]) => `
          <div class="priority-col">
            <div class="priority-col-title">
              <span class="dot" style="background:${colors[level]}"></span>
              ${level} <span class="badge badge--${level.toLowerCase()}">${items.length}</span>
            </div>
            <ul>${items.length
              ? items.map(i => `<li>• ${i.text}</li>`).join('')
              : '<li style="opacity:0.4">No items</li>'
            }</ul>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderEmailReplies(replies) {
    if (!replies.length) {
      outEmail.innerHTML = '<p style="opacity:0.5">No emails provided for analysis.</p>';
      return;
    }
    outEmail.innerHTML = replies.map(r => `
      <div class="email-reply">
        <div class="email-reply-label">Reply — ${r.intent.replace('-', ' ')}</div>
        <div class="email-reply-subject">RE: ${r.subject}</div>
        <div class="email-reply-body">${r.reply}</div>
      </div>
    `).join('');
  }

  function renderSchedule(schedule) {
    const typeIcons = {
      'planning': '📋',
      'deep-work': '🔥',
      'break': '☕',
      'admin': '📧',
      'focused': '💻',
      'light': '📝'
    };
    outSchedule.innerHTML = schedule.map(s => `
      <div class="schedule-block${s.type === 'break' ? ' sched-break' : ''}">
        <span class="sched-time">${s.time}</span>
        <div>
          <div class="sched-label">${typeIcons[s.type] || '📌'} ${s.label}</div>
          <div class="sched-type">${s.type.replace('-', ' ').toUpperCase()}${s.priority ? ` · ${s.priority}` : ''}</div>
        </div>
      </div>
    `).join('');
  }

  function renderNextAction(decision) {
    outAction.innerHTML = `
      <div class="next-action-box">
        <div class="next-action-title">🚀 ${decision.action}</div>
        <div class="next-action-reason">${decision.reason}</div>
        ${decision.source ? `<div style="margin-bottom:8px"><span class="badge badge--${(decision.priority || '').toLowerCase()}">${decision.priority}</span> <span style="font-size:0.72rem;color:var(--text-muted)">from ${decision.source}</span></div>` : ''}
        <p style="font-size:0.78rem;color:var(--accent);font-weight:500;">${decision.recommendation}</p>
        ${decision.deferrable.length ? `
          <div class="next-action-defer">
            <p>Tasks that can be safely deferred:</p>
            <ul>${decision.deferrable.map(d => `<li>${d}</li>`).join('')}</ul>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderRecommendations(recs) {
    outRecs.innerHTML = recs.map(r => `
      <div class="rec-item">
        <span class="rec-icon">${r.icon}</span>
        <div class="rec-content">
          <div class="rec-title">${r.title}</div>
          <div class="rec-desc">${r.desc}</div>
        </div>
      </div>
    `).join('');
  }

  // ═══════════════════════════════════════════
  // LOADING ANIMATION
  // ═══════════════════════════════════════════
  const PHASES = [
    'Phase 1: Analyzing Intents…',
    'Phase 2: Extracting Tasks…',
    'Phase 3: Assigning Priorities…',
    'Phase 4: Generating Email Replies…',
    'Phase 5: Optimizing Schedule…',
    'Phase 6: Computing Next Action…',
    'Phase 7: Generating Recommendations…',
    'Finalizing Dashboard…'
  ];

  function showLoading() {
    loadingOverlay.classList.add('active');
    phaseBar.style.width = '0%';
    loaderPhase.textContent = PHASES[0];
  }

  function updatePhase(index) {
    const pct = ((index + 1) / PHASES.length) * 100;
    phaseBar.style.width = pct + '%';
    loaderPhase.textContent = PHASES[index] || PHASES[PHASES.length - 1];
  }

  function hideLoading() {
    loadingOverlay.classList.remove('active');
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  // ═══════════════════════════════════════════
  // MAIN RUN
  // ═══════════════════════════════════════════
  async function runAILOS() {
    const email    = inputEmail.value.trim();
    const tasks    = inputTasks.value.trim();
    const goals    = inputGoals.value.trim();
    const meetings = inputMeetings.value.trim();

    if (!email && !tasks && !goals && !meetings) {
      shakeButton();
      return;
    }

    showLoading();
    emptyState.style.display = 'none';

    // Phase 1
    await sleep(400);
    updatePhase(0);
    const analysis = analyzeIntents(email, tasks, goals, meetings);

    // Phase 2
    await sleep(400);
    updatePhase(1);
    const extractedTasks = extractTasks(email, tasks, goals, meetings);

    // Phase 3
    await sleep(350);
    updatePhase(2);
    const prioritized = assignPriorities(extractedTasks);

    // Phase 4
    await sleep(400);
    updatePhase(3);
    const emailReplies = generateEmailReplies(email);

    // Phase 5
    await sleep(400);
    updatePhase(4);
    const schedule = optimizeSchedule(prioritized);

    // Phase 6
    await sleep(350);
    updatePhase(5);
    const decision = decideNextAction(prioritized);

    // Phase 7
    await sleep(350);
    updatePhase(6);
    const recs = generateRecommendations(analysis, prioritized, decision);

    // Finalize
    await sleep(300);
    updatePhase(7);
    await sleep(400);

    // Render
    renderOverview(analysis, extractedTasks.length);
    renderExtractedTasks(extractedTasks);
    renderPriorityMatrix(prioritized);
    renderEmailReplies(emailReplies);
    renderSchedule(schedule);
    renderNextAction(decision);
    renderRecommendations(recs);

    hideLoading();
    results.classList.remove('hidden');

    // Scroll to results on mobile
    if (window.innerWidth <= 960) {
      results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Shake effect on empty run
  function shakeButton() {
    btnRun.style.animation = 'none';
    btnRun.offsetHeight; // reflow
    btnRun.style.animation = 'shake 0.4s ease';
    setTimeout(() => { btnRun.style.animation = ''; }, 500);
  }

  // Inject shake keyframes
  const shakeStyle = document.createElement('style');
  shakeStyle.textContent = `
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      20% { transform: translateX(-6px); }
      40% { transform: translateX(6px); }
      60% { transform: translateX(-4px); }
      80% { transform: translateX(4px); }
    }
  `;
  document.head.appendChild(shakeStyle);

  // ═══════════════════════════════════════════
  // EVENT LISTENERS
  // ═══════════════════════════════════════════
  btnRun.addEventListener('click', runAILOS);

  btnDemo.addEventListener('click', () => {
    inputEmail.value    = DEMO.email;
    inputTasks.value    = DEMO.tasks;
    inputGoals.value    = DEMO.goals;
    inputMeetings.value = DEMO.meetings;

    // Visual feedback
    document.querySelectorAll('.input-module').forEach(m => m.setAttribute('open', ''));
    btnDemo.textContent = '✓ Demo Loaded';
    btnDemo.style.color = 'var(--success)';
    setTimeout(() => {
      btnDemo.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 4h12M2 8h8M2 12h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg> Demo Mode`;
      btnDemo.style.color = '';
    }, 2000);
  });

})();
