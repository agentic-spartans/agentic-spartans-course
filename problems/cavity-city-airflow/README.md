# Wind in a city street

Contributor: Spartan Agentic AI Studio, Michigan State University
Cartoon: Two city buildings seen from the side, with wind blowing over their roofs and a large swirl of air turning between them in the street below.
Run time: about 85 minutes per run
Run cost: about $0.38 per run
Model: GPT-6 Luna, high reasoning effort

## The problem

City planners study street-canyon airflow because it carries pollutants and heat. We model a 20 m by 20 m canyon as a 2D incompressible laminar lid-driven cavity at Re = 100 (far below real street values), with the lid moving right at rooftop speed U. The agent team writes a Python solver, validates it on fully developed 2D channel flow (exact solution) and the lid-driven cavity (published centerline velocities), and scales the cavity solution to the canyon.

![Schematic: rooftop wind at speed U drives a vortex whose center (star) the team computes. Width W and height H are 20 m; dashed line 0.1 H sits 2 m above the street.](sketch.png)

## What we want to find out

- Where is the vortex center (stream function minimum), in meters from the left building and above the street?
- What is the maximum horizontal velocity magnitude |u|/U along y = 0.1 H (2 m above the street)?
- Does the solver reproduce the exact fully developed 2D channel profile and agree with published cavity centerline velocities?

## What the agent team does

![You talk to the orchestrator, and you approve the plan from the planner before the implementer starts. The reviewer and verifier send problems back to the implementer. The report writer sends you the report.](team.png)

The implementer writes the solver, runs both benchmarks, and generates all tables and figures. The reviewer checks the code; the verifier reruns both benchmarks and independently recomputes errors and canyon values. You receive the code, tables, figures, a short summary, and a Word report.

## What the calculation leaves out

The model is isothermal and omits 3D effects, turbulence, and heat or pollutant transport. At city wind speeds, flow in this canyon is turbulent (Re around 10^7), so this solution shows the laminar vortex pattern, not turbulent street velocities.

## What you need to run it

The solver runs offline in Python 3 (NumPy, SciPy, Matplotlib); each benchmark must run in under 5 minutes on a laptop. The agent team uses an AI model: a run costs about $0.38 and stops when it has spent $3.

## What a good answer looks like

- Both Re = 100 benchmarks must pass a verifier rerun (80x20 channel, 40x40 cavity cells), with settings matching the task and delivered fields and tables agreeing with the rerun. In the channel, dimensionless |u-u_exact| and |v| are <= 1e-12 at every node. In the cavity, vertical-centerline u/U and horizontal-centerline v/U match Ghia, Ghia and Shin (1982) within 0.05 pointwise. Both reach steady state (residuals below 1e-12 channel, 1e-6 cavity for the last 200 steps) with maximum absolute cell divergence <= 1e-10.
- The solver follows the prescribed Chorin projection method on a staggered grid. It predicts velocities explicitly with second-order central differences for convection and diffusion, solves the pressure Poisson equation iteratively with homogeneous Neumann boundary conditions, and corrects velocities with the pressure gradient. It reads wall, inflow and outflow boundaries from a case file and refuses inadmissible cases, such as net inflow without outflow. Without code changes, it also matches hand-derived profiles for two new boundary combinations set by the verifier, within 1e-9 at every node (maximum absolute cell divergence <= 1e-10).
- Code-generated tables and figures (labeled axes, units) match the data and answer every question. The verifier independently computes the vortex center and maximum |u|/U on y = 0.1 H; solver values must agree with the verifier's within one cell width (position) and 1e-3 (|u|/U).
- The summary states model assumptions and why a laminar solution cannot give turbulent street velocities. It gives reproduction commands, a matching results table, the Ghia et al. (1982) citation, and an AI disclosure naming the model.

## What the team found

Our sample run passed all of the verifier's checks, and our own later check confirmed every answer.

- The vortex center sits 12.5 m from the left building (0.625 W) and 15.0 m above the street (0.75 H), high and slightly downwind of the canyon center (0.5 m grid spacing).
- The maximum |u|/U along y = 0.1 H is 0.0635. There the flow runs right to left, against the rooftop wind.
- Both benchmarks passed. The maximum dimensionless channel errors are 1.38e-14 in u and 3.55e-15 in v. The cavity's largest difference from Ghia et al. (1982) is 0.0087 for v/U on the horizontal centerline and 0.0048 for u/U on the vertical centerline, both within 0.05. The cavity's maximum absolute cell divergence is 2.46e-13.

![The main vortex fills most of the canyon, centered at the star ("swirl center"). Along the dashed line ("2 m up"), return flow peaks at the dot ("fastest: 6.35%"). Color shows speed normalized by rooftop wind speed; white curves are streamlines.](sample_1.png)

![The solver (line) matches Ghia et al. (1982) (dots) for horizontal velocity along the vertical centerline, from bottom wall (0) to lid (1).](sample_2.png)
