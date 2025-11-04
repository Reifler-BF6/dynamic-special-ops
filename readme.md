# Dynamic Special Ops

True PvE experience for 1-8 players featuring dynamic objectives across Battlefields larger maps, intended as a slower, customizable Battlefield experience.

## Main Features
* Missions consisting of multiple dynamically generated objectives, with randomized locations and enemies
* High customizability to change the difficulty, vehicle availability, objective availability and various mission parameters
* Most things are randomized but guided by the selected mission parameters and player count to ensure a replayable but reasonable experience
* Custom bot scripts to improve enemy behaviour, from dynamic equipment based on parameters to automatic patrolling and reactivity to players

*Note that some of the features may not be available in the current version, see Current Status & Roadmap further below for details

## How-To

### Mission Setup
Right next to spawn, on the hut, you will find a little white box with an interaction point. Interact with it to open the mission setup screen.
Every player can open the screen simultaneously, but changes are not synchronized and only one player can start the mission.
After setting parameters, click "Start Mission" to start the mission, which generates objectives and spawns ally vehicles.

![Setup Location](readme-img/setup-button.png)

#### General Settings
**Player Count:** Influences the amount of enemies\
**Objective Count:** The amount of objectives to generate\
**Objective Difficulty:** Influences the amount of enemies, their gear and other variables per objective (default: Medium)\
**Enemy Difficulty:** Influences enemy strength, like bot health and damage (default: Medium)

#### Ally Settings
**Light Vehicles**: Wether light vehicles (IFV) are available\
**Heavy Vehicles**: Wether heavy vehicles (AA, MBT) are available\
**Air Vehicles**: Wether helicopters and jets are available

#### Enemy Settings
**Light Vehicles**: Wether enemies can have light vehicles (Transport, IFV). Using option "Transport" means only the transport vehicles are available.\
**Heavy Vehicles**: Wether enemies can have heavy vehicles (AA, MBT).\
**Air Vehicles**: (Upcoming) Wether enemies can have helicopters and jets available. Using option "Transport" means only transport helicopters are available.

#### Objective Types
Enable / Disable generation of specific objective types

### During the mission
Once the mission is started, objectives are marked by a world icon. Note that display of these icons is sometimes janky (especially where some icons are temporarily not displayed), unfortunately this seems to be BF and I cannot do much about it.
The top-left screen shows the current mission progress (objectives done) as well as information about the nearest uncompleted objective (updated every 5 seconds).
As soon as all objectives are completed the mission ends and XP are awarded (based on BF Portal).

### General & Configuration Advice
* Players deal double damage against bots, which is why bots on Medium and Hard have 200 health (therefore requiring the same amount of shots as enemy players in PvP)
* Vehicles are only partially affected by difficulty settings, and may be comparatively strong on Easy difficulty
* Inbalanced vehicles (especially Heavy & Air) for either side make the mission trivial or very difficult
    * Currently this can also happen with "Random" settings, see Roadmap
* Ally transport vehicles always spawn, even when vehicles are turned off
* The last 5 enemies of a Conquer or Hold objective are automatically pinged to reduce search time (configurable in the future)

## Current Status & Roadmap
The current version 0.5 serves as a showcase of the general concept with limited map and objective type availability.
Full missions can be played on Operation Firestorm using the Conquer (or the preview of Conquer & Hold) objective, rewarding custom XP for level progress.

### v0.5 (Initial Release, Current Version)
* Working missions with 1-4 objectives and all foundational mission parameters available
* Operation Firestorm available with 9 objective locations
* Bot scripts for patrolling, reactivity, travelling
* Conquer objective type available
    * Preview version of Conquer & Hold is available, maximum one Conquer & Hold objective can spawn

### v0.6 (ETA 2-3 weeks)
* Full release for Operation Firestorm (~16 objective locations)
* One additional map with full availability
* Full release of Conquer & Hold + one additional objective type
    * Vastly improved reinforcement spawning and behaviour for Conquer & Hold
* Improved bot behaviour when patrolling, less unnecessary movement when engaging player
* Improved bot targeting
* More balanced behaviour when mission parameters are random

### v0.7
* Additional map(s) with full availability
* Better behaviour for bots in vehicles
* Full support for joining in-progress missions
* Additional objective types

### v0.8
* Additional map(s) with full availability
* Bot behaving as squads
* More respawn / death options

### v0.9
* Additional map(s) with full availability
* Aerial vehicles for enemies

### Undetermined Version / Possible Features
* Availability of all large & medium maps (maybe small too, feasibility to be tested)
* Availability of the new BR maps
* Expansion of vanilla maps (expanded borders + new objective locations)
* Mil-Sim mode for use with Hardcore ruleset

## Known Issues
* Players joining the game after a mission was started generally works but may contain bugs right now, especially related to GUI display
* Janky world icon display (possibly not fixable as of right now)
* Driver of enemy vehicle may sometimes die upon entering the vehicle
* Enemies for Hold phase of Conquer & Hold may be unable to reach the objective
* Enemy vehicles may behave weird due to BF-internal behaviour I don't fully understand yet
* Enemy engineers rarely use their launchers against vehicles
    * Seems to be common with bots rarely using gadgets and/or taking a long time to do so
* Many issues with the post-mission menu (placeholder squads, top squad display, score display, battlepass points)
    * Currently assumed to be general issues with portal
* Bots sometimes jump off buildings while patrolling (they survive and continue the patrol as normal, unclear if fixable)
* Sometimes the top-right display does not update to show the closest objective