const fs = require('fs');

const readline = require("readline");
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question("Map: ", e => {
  if (e == null || e === ""){
    console.error("No map entered!");
    rl.close();
    return;
  }
  main(e);
  rl.close();
});

function main(map){
  let data = JSON.parse(fs.readFileSync("../map/" + map + ".spatial.json", "utf-8"));

  let out = {};

  for(let entry of data.Portal_Dynamic){
    // Skip all entries that are not under Objectives root node
    if(!entry.id.startsWith("Objectives")) continue;

    // Area trigger for an objective
    if(entry.type === "AreaTrigger"){
      let key = entry.ObjId;

      // Verify key range
      if(key < 1000 || key > 9999){
        console.error("Invalid ObjId for objective " + entry.id + ": Not in range (is: " + key + ")");
        continue;
      }

      // Verify ending in 00
      if(key % 100 != 0){
        console.error("Invalid ObjId for objective " + entry.id + ": Must be divisible by 100 (is :" + key + ")");
        continue;
      }

      // Create entry for this area
      out[key] = {
        pos: "RfLib.ModUtil.vec3(" + entry.position.x + "," + entry.position.y + "," + entry.position.z + ")",
        size: entry.objectiveSize || 0,
        infantrySpawners: {},
        vehicleSpawners: {},
        vehiclePaths: {}
      }

      if(entry.preventReinforcementSpawners != null && entry.preventReinforcementSpawners.length > 0){
        out[key].preventReinforcementSpawners = entry.preventReinforcementSpawners;
      }
    }

    // Infantry spawner
    if(entry.type === "AI_Spawner"){
      let key = entry.ObjId;

      let objectiveKey = Math.floor(key / 100) * 100; // Last two numbers replaced with 00

      // Objective must already exist
      if(!(objectiveKey in out)){
        console.error("Entry " + entry.id + " appears before objective; objective ObjId is " + objectiveKey);
        continue;
      }
      
      // Key must be between xx01 and xx70
      let inObjectiveKey = key - objectiveKey;
      if(inObjectiveKey < 1 || inObjectiveKey > 60){
        console.error("Entry " + entry.id + " has invalid ObjId (not in range for AISpawner, is: " + inObjectiveKey + ")");
        continue;
      }

      // Key must not exist already
      if(key in out[objectiveKey].infantrySpawners){
        console.error("Entry " + entry.id + " has duplicate ObjId (is: " + objectiveKey + ")");
        continue;
      }

      // Create entry with type
      out[objectiveKey].infantrySpawners[key] = {
        type: entry.spawnerType || 0,
        pos: "RfLib.ModUtil.vec3(" + entry.position.x + "," + entry.position.y + "," + entry.position.z + ")"
      }

      // Set patrol target if true
      if(entry.patrolTarget){
        out[objectiveKey].infantrySpawners[key].patrolTarget = true;
      }
      
      // Set maxCount if set and over 0
      if(entry.maxCount != null && entry.maxCount > 0){
        out[objectiveKey].infantrySpawners[key].maxCount = entry.maxCount;
      }
    }

    // Vehicle spawner
    if(entry.type === "VehicleSpawner"){
      let key = entry.ObjId;

      let objectiveKey = Math.floor(key / 100) * 100; // Last two numbers replaced with 00

      // Objective must already exist
      if(!(objectiveKey in out)){
        console.error("Entry " + entry.id + " appears before objective; objective ObjId is " + objectiveKey);
        continue;
      }
      
      // Key must be between xx71 and xx80
      let inObjectiveKey = key - objectiveKey;
      if(inObjectiveKey < 61 || inObjectiveKey > 70){
        console.error("Entry " + entry.id + " has invalid ObjId (not in range for VehicleSpawner, is: " + inObjectiveKey + ")");
        continue;
      }

      // Key must not exist already
      if(key in out[objectiveKey].vehicleSpawners){
        console.error("Entry " + entry.id + " has duplicate ObjId (is: " + objectiveKey + ")");
        continue;
      }

      // Create entry with type
      out[objectiveKey].vehicleSpawners[key] = {
        pos: "RfLib.ModUtil.vec3(" + entry.position.x + "," + entry.position.y + "," + entry.position.z + ")"
      };
    }
    
    // Waypoint Path for vehicles
    if(entry.type === "AI_WaypointPath"){
      let key = entry.ObjId;
      let objectiveKey = Math.floor(key / 100) * 100; // Last two numbers replaced with 00

      // Objective must already exist
      if(!(objectiveKey in out)){
        console.error("Entry " + entry.id + " appears before objective; objective ObjId is " + objectiveKey);
        continue;
      }
      
      // Key must be between xx81 and xx90
      let inObjectiveKey = key - objectiveKey;
      if(inObjectiveKey < 71 || inObjectiveKey > 80){
        console.error("Entry " + entry.id + " has invalid ObjId (not in range for WaypointPath, is: " + inObjectiveKey + ")");
        continue;
      }

      // Key must not exist already
      if(key in out[objectiveKey].vehiclePaths){
        console.error("Entry " + entry.id + " has duplicate ObjId (is: " + objectiveKey + ")");
        continue;
      }

      // Create entry with type
      out[objectiveKey].vehiclePaths[key] = {
        weight: entry.pathWeight || 0
      }

      // Get Points
      let pointsObj = Object.values(data.Portal_Dynamic).find(e => e.id === entry.Waypoints);
      if(pointsObj != null){
        out[objectiveKey].vehiclePaths[key].points = pointsObj.points.map(e => "RfLib.ModUtil.vec3(" + e.x + "," + e.y + "," + e.z + ")");
      }else{
        console.warn("Could not find points for waypointpath " + key);
      }
    }
  }

  let outStr = JSON.stringify(out);
  outStr = outStr.replaceAll("\"", "");
  outStr = "const ObjectiveSites: { [key: number]: ObjectiveSite } = " + outStr;
    fs.writeFileSync("../map/mapInfo/" + map + "_objectives.ts", outStr);
}