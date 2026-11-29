# Agent placement across computers

Decided by Scott, 2026-11-29 (survey "Раздача агентов по компьютерам"). The goal: the PC's processor is the limit for
many parallel agents, so a head spreads its agents over the computers chosen for its project, in the user's order.

## Decisions

1. **Where the list lives.** In `/team`, on the head's topic: each head (project) has its own list of team computers
   and their order. Computers not in the list take no agents (a corporate Mac stays out).
2. **Busy.** A computer is full at 90% processor (85% until 2026-11-29): the next agent goes to the next computer in the order.
3. **All full.** The new agent goes to the least loaded computer of the list, at once.
4. **Apps.** A task that needs a desktop app (Roblox Studio, Blender, After Effects) goes where the app is, even when
   that computer is lower in the order or busy.
5. **Outside the list.** The head may start an agent on a computer outside the list only with the user's yes (a button).
6. **The user at the computer.** While the user is at a computer (mouse or keyboard within 2 minutes), it is full at
   65% instead of 90% (50% until 2026-11-29): the rest is the user's own (work, recording). Its place in the order doesn't change.
7. **Running agents stay.** Placement applies to new agents only; an agent never moves while it works.
8. **The cloud** can be ticked in the list like any computer: for light code work with no apps.
9. **Files outside git** (.blend, .rbxl, textures) an agent needs elsewhere: the head copies them itself (`copy_files`).
10. **Pause.** "🎮 Pause" on a computer's card takes it for the user (a game) for 1, 3, 8 hours or until ended: no
    agent is placed or named there; agents at work stop after their current step (decided 2026-11-29) and go on
    by themselves when it ends; the user's own topics there work as ever.

## How it works

- An agent started without a computer is placed by the bot, by these rules; a computer offline or locked is skipped.
- An agent placed on another computer gets the project there through git (`sync_branch`: push, clone or fetch), on
  its own branch when it has one. What is not committed stays where it is.
- Load is what the agents report (`load` messages: processor busy, the user's idle time). A computer that just got an
  agent counts it as extra load until its next report, so several agents started at once don't all land on one.
- A computer not in the list and no list at all: as before, the head's own computer, or the one the head names.
