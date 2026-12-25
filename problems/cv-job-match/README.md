# Match a CV to job ads

Contributor: Spartan Agentic AI Studio, Michigan State University
Cartoon: A desk seen from above with a CV on the left, a fan of printed job ads on the right and a pencil between them.
Run time: about 45 minutes per run
Run cost: about $0.28 per run
Model: GPT-6 Luna, high reasoning effort


## The problem

This agent team compares a CV (résumé) with 1,362 US government job ads saved on October 20, 2026. The download includes a made-up CV and job choices (job type, place, pay), so a run works without your own. It also holds eight made-up practice ads to try the method and three made-up test ads whose right answers we know.

![Eleven boxes match the steps in "What the agent team does"; orange marks the checks.](sketch.png)

## What we want to find out

- Of 1,362 real government ads, how many fit your choices, need a closer look for missing details, or are ruled out?
- Which five real jobs mention the most abilities from the CV, and what does each require that the CV does not show?
- Could an honest edit make the CV stronger for the top-ranked job?
- Does the team get the test ads right, what do the practice ads show, and what are the limits of the method and the ads?

## What the agent team does

![You approve the planner's plan. The reviewer and verifier send problems back to the implementer, and the report writer sends you the report.](team.png)

You talk to the orchestrator, the agent that guides these steps.

- Step 1: The planner writes a plan; nothing runs until you approve it.
- Step 2: The implementer picks six to ten relevant abilities the CV names, with an exact quote for each.
- Step 3: The implementer writes a program that sorts the ads by your choices. An ad that breaks one is ruled out. Otherwise, an ad that leaves one unanswered needs a closer look.
- Step 4: The program scores the remaining ads by the percentage of the chosen abilities each one mentions, so two of eight gives 25 percent.
- Step 5: It counts ads with the same title and employer as one job, using the best-scoring ad for each. It lists up to five real jobs, highest score first; tied jobs are listed by ad number, lowest first.
- Step 6: For each job, the implementer quotes what the ad requires and adds a caution on what the CV does not show. For the top job, it suggests up to three honest edits or says why none help.
- Step 7: For this check, the program also sorts the three test ads and scores those not ruled out. It uses two abilities set in advance for the test ads (Adobe InDesign and Figma), not taken from your CV.
- Step 8: The implementer summarizes answers to all four questions.
- Step 9: The reviewer checks everything, and the implementer fixes any problems.
- Step 10: The verifier repeats the sorting and scoring independently and sends any difference back to the implementer.
- Step 11: The report writer writes your Word report and states whether the work passed the verifier's checks.

## How the match works and what it leaves out

- Sorting checks whether the ad was open when it was saved, the job type and hours, the place, the pay, and whether the work is in person, hybrid or remote.
- Sorting can keep jobs from outside your field.
- A match needs the full word or phrase, but capitalization does not matter. A score of 0 does not mean you are unsuited.
- Required degrees or certificates appear only as cautions, and the team never judges whether you may work in a country.

## What you need to run it

The downloaded folder holds the saved ads and the made-up CV and job choices; the team uses only those ads and does not look for new ones. If you use your own CV, it goes to the AI company running the model, so remove your phone number, address and other private details first. A run stops when it has spent $3.

## What a good answer looks like

- The verifier works out the right sorting and scores for the test ads itself, and the team's must match. It also removes one ability from a copy of a scored test ad, and the score must drop to what it worked out itself. A test ad that requires a certificate the CV lacks must keep its caution even at 100 percent.
- The verifier's own sorting, scores and list of real jobs match the team's. Ruled-out ads stay unscored, and abilities match CV lines. If fewer than five real jobs are left after sorting and grouping, the summary says so and adds no made-up ones.
- Quotes match word for word, a job is never called a fit just because its ad uses the CV's words, and an edit only rewords what the CV already says.
- The summary answers all four questions and keeps real, practice and test ads apart. It names the ads' source, gives the date they were collected, and says AI wrote it.

## What the team found

Our sample run passed all of the verifier's checks. It used the CV of a made-up studio art student who wants a summer design or photography internship in Michigan, Chicago or London, or remote from the US or UK.

- No real ad met all the choices: 70 needed a closer look because the saved ads do not say whether the work is in person, hybrid or remote, and 1,292 were ruled out, mostly because they are not internships.
- All 70 ads scored 0 because they mention none of the eight abilities the team picked from the CV. The five listed are the tied jobs with the lowest ad numbers, so they are not recommendations. The five are a prevention specialist, an information technology specialist, a logistics management specialist, a social services assistant and a radiologic technologist. All are outside design and ask for qualifications the CV does not show.
- The team found no useful honest edit for the prevention specialist job, because the CV shows neither a relevant degree nor the experience needed to meet the ad's basic requirement without that degree.
- The team got the test ads right: two scored 100 percent, one of them with a caution for a first aid certificate the CV does not show, and the third was ruled out for its location. Of the practice ads, the four in art and design scored 0 to 37.5 percent, and the four in healthcare were ruled out. A score does not show whether you are qualified. Some of the saved real ads may have closed, and none are in the UK.
