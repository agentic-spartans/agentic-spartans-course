# Pick a future by its Tuesday

Contributor: Spartan Agentic AI Studio, Michigan State University
Cartoon: An open diary on a desk seen from above, with a garden trowel, a wrench, a stick of chalk and a cup of coffee around it.
Run time: about 50 minutes per run
Run cost: about $0.71 per run
Model: GPT-6 Luna, high reasoning effort

## The problem

A job title makes you think about how respected the job is and who does it. What you actually live with is an ordinary working day, such as a Tuesday. This agent team writes diaries of a Tuesday in many different jobs, scores them on workday moments you rate, such as a stretch of focused work, and lets you pick a diary before you see any job title.

![The eight boxes show the steps of a run in order; the orange box is the verifier's check.](sketch.png)

## What we want to find out

- What matters most to you in an ordinary workday?
- Which diary would you pick if you could not see the job title?
- What job is behind the diary you picked?

## What the agent team does

![The orchestrator guides the planner, diary writers, moment scorers, verifier and report writer. You approve the plan, rate moments and pick a diary; work that fails the verifier's checks goes back to the orchestrator.](team.png)

The orchestrator is the agent you talk to, and it gives every other agent one task.

- Step 1: The planner writes the plan, lists 10 workday moments, and picks 50 jobs whose workday has at least one of these moments. Each job gets a label, such as J13, so the team can show you its diary without naming the job.
- Step 2: You approve the plan or ask for changes, then rate each moment from 1 (dislike) to 5 (favorite) without seeing the jobs.
- Step 3: Diary writers work at the same time. For each job, they write a diary of an ordinary Tuesday, about 150 words long, that never names the job.
- Step 4: Moment scorers also work at the same time, and they do not see the job names. They score how clearly each moment shows up in each diary, from 0 (not there) to 5 (clearly there). For each score, they include a line copied word for word from the diary.
- Step 5: The verifier makes three checks: job names stay hidden, quotes match word for word, and most moments appear. The team redoes failed work before you see any diary.
- Step 6: The team ranks the diaries by how well their moments match your ratings. You read the top ones, shown only by label, and pick the Tuesday you like best.
- Step 7: Only now does the orchestrator tell you the job behind the diary you picked.
- Step 8: The report writer writes a Word report on the task, checks, results and team process. You then add your own judgment of the result to the report.

## How the diaries are ranked and what it leaves out

- Diaries rank higher when the moments you rated highest show up clearly in them, and the team shows its ranking rule with the top diaries.
- Pay, schooling and location do not count.
- AI invents every diary, showing what a Tuesday could be like rather than a real person's day.
- The three checks test the rules of this exercise, such as hidden job names and exact quotes. They do not test whether a diary is true to the job.

## What you need to run it

You need only OpenCode and the downloaded folder. A run stops when it has spent $3. To start small, as our tester did, ask for 5 moments and 25 jobs when the team shows its plan. The run time and cost on this page are for that smaller size.

## What a good answer looks like

- No job name reaches you or the moment scorers before you pick.
- Every scored moment comes with a line copied word for word from its diary.
- Most moments show up in at least one diary.

## What the team found

Our sample run, with 5 moments and 25 jobs, met only one of the task's three original checks, so read our tester's pick as a demonstration, not a checked result. The check it met is the one on moments: every moment appeared in at least one diary.

The other two checks failed, and the verifier caught both problems. In an early round, a moment scorer worked from a diary that still held its job title, so the team repeated the scoring. While looking into this, our tester also saw the diary lines that held job titles, before picking a diary. Later, one copied quote did not match its diary word for word. The team corrected it, but our tester chose not to have the correction checked.

- Of the five moments, focused work mattered most to our tester, who rated it 5 out of 5.
- Our tester picked the diary labeled J13, which ranked fourth of 25, behind three diaries that shared the top score.
- J13 described a journalist's Tuesday. For one of the five moments, checking the schedule and messages, the moment scorers gave it 5 out of 5 and quoted "Tuesday morning began with the newsroom calendar, overnight messages, and a call to my editor about the neighborhood meeting."
