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

  let out = {
    infantrySpawners: {},
    vehicleSpawners: {}
  };

  for(let entry of data.Portal_Dynamic){
    // Skip all entries that are not under Reinforcements root node
    if(!entry.id.startsWith("Reinforcements")) continue;

    // Infantry spawner
    if(entry.type === "AI_Spawner"){
      let key = entry.ObjId;
      
      // Key must be between 121 and 130
      if(key < 121 || key > 130){
        console.error("Entry " + entry.id + " has invalid ObjId (not in range for AISpawner, is: " + key + ")");
        return;
      }

      // Key must not exist already
      if(key in out.infantrySpawners){
        console.error("Entry " + entry.id + " has duplicate ObjId (is: " + key + ")");
        return;
      }

      // Create entry with type
      out.infantrySpawners[key] = {
        pos: "RfLib.ModUtil.vec3(" + entry.position.x + "," + entry.position.y + "," + entry.position.z + ")"
      }
    }

    // Vehicle spawner
    if(entry.type === "VehicleSpawner"){
      let key = entry.ObjId;      

      // Key must be between 131 and 140
      if(key < 131 || key > 140){
        console.error("Entry " + entry.id + " has invalid ObjId (not in range for VehicleSpawner, is: " + key + ")");
        return;
      }

      // Key must not exist already
      if(key in out.vehicleSpawners){
        console.error("Entry " + entry.id + " has duplicate ObjId (is: " + key + ")");
        return;
      }

      // Create entry with type
      out.vehicleSpawners[key] = {
        pos: "RfLib.ModUtil.vec3(" + entry.position.x + "," + entry.position.y + "," + entry.position.z + ")"
      };
    }
  }

  let outStr = JSON.stringify(out);
  outStr = outStr.replaceAll("\"", "");
  outStr = "const ReinforcementSpawners: ReinforcementSpawner = " + outStr;
  fs.writeFileSync("../map/mapInfo/" + map + "_reinforcements.ts", outStr);
}