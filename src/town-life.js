import {mulberry32} from './field.js';
import {friends} from './town-story.js';

// Bearings face east at zero. Every route sits on a surveyed pedestrian strip.
// Endpoints stop short of the lift doors, parade ring and trial lanes.
const PORTER='Porter',BAKER='Baker',STEWARD='Steward',OPERATOR='Operator';
const height={Porter:1.013,Baker:.935,Steward:.926,Operator:.991};
const errand={Eli:'crate',Lin:'bread',Nell:'wave',Ada:'chat',Ward:'case',
  Rafe:'book',Dane:'wave',Kerr:'chat',Lark:'book',Ivo:'case',Kit:'bread',Vera:'wave'};
const hints={Eli:19,Lin:12,Nell:63,Ward:13,Ada:12,Rafe:29,June:26,Dane:20,Kerr:4,Iona:19,
  Lark:8,Roy:16,Mara:14,Ivo:9,Kit:17,Lenn:19,Oren:14,Vera:10};
const streetY=x=>x<0?26.48+x*.029:x<30?26.49+x*.0105:26.805+(x-30)*.049;
const squareY=(x,z)=>27.82-(x+56)*.146-(z+18.2)*.053;
const friendLines=[
  'There you are, love. I stitched the strap on your pack. Let me come with you this time.',
  'It’s been too long. Remember how we cracked the practice shields? I still know where to strike.',
  'I saved you a seat on the roof. First, let’s see if I can still beat you across the court.'
];

export function roster(original) {
  const random=mulberry32(239801);
  const residents=original.map((person,index)=>({...person,prop:errand[person.id]??'idle',
    destination:hints[person.id],look:3+(index*7)%15}));
  // The browser collision floor follows the sloping stones, not the native
  // simplified plaza. Move the studio usher out of the first row of seats.
  for(const person of residents) {
    if(person.id==='Nell')person.a=person.b=[5.96,-3.24,26.51];
    if(person.id==='Ada')person.a=person.b=[-48.38,-15.39,26.68];
    if(person.id==='Rafe')person.a=person.b=[-48.39,-25.13,26.99];
    if(person.id==='June')person.b=[-42.86,-18.44,26.58];
    if(person.id==='Oren')person.a=person.b=[558.55,56.7,12.70];
  }
  for(let i=0;i<friends.length;i++) {
    const {name,home}=friends[i];
    residents.push({id:name,wardrobe:[STEWARD,PORTER,OPERATOR][i],friend:true,
      scale:[.922,1.033,.929][i],phase:random(),a:home,b:home,bearing:[141,-37,-139][i],
      look:i,pace:0,line:friendLines[i],prop:['scarf','wave','book'][i]});
  }
  let level=streetY;
  function pin(x,z) {return [x,z,typeof level==='number'?level:level(x,z)]}
  function place(id,outfit,x,z,bearing,prop,line,destination) {
    const at=pin(x,z);
    const guest={id,wardrobe:outfit,scale:height[outfit]+(random()-.5)*.087,phase:random(),a:at,b:at,
      bearing,prop,pace:0,look:3+Math.floor(random()*15),line,destination};
    residents.push(guest);
    return guest;
  }
  function walk(id,outfit,x,z,u,v,phase,prop,line,destination) {
    const guest=place(id,outfit,x,z,0,prop,line,destination);
    guest.b=pin(u,v);guest.phase=phase;
    guest.pace=(prop==='crate'||prop==='bread'?.978:1.165)+random()*.272;
    return guest;
  }
  // Walk to the mill. The open central lane stays usable on horseback.
  place('Orla',BAKER,3.31,2.48,-128,'wave','Mallow likes apples. Save one for the ride.',12);
  place('Bram',PORTER,6.91,-2.91,196,'chat','Keep clear of the wheels. These cobbles make the carts run away.');
  place('Ruth',STEWARD,10.61,3.47,-105,'book','Ren is waiting by the clock in Shiftbell Square.',12);
  place('Art',OPERATOR,11.62,3.03,151,'chat','Only six minutes since the whistle and my feet already hurt.');
  place('Theo',BAKER,13.7,-3.4,88,'bread','Fresh rolls! The first tray went straight to the platform.',19);
  place('Rose',STEWARD,14.36,-2.38,-114,'chat','That’s my washing up there. If the wind takes it, mind your head.');
  place('Pax',PORTER,18.48,3.47,-145,'crate','All the way to the docks and back. My arms are done.',5);
  place('Seth',OPERATOR,22.13,-3.43,78,'wave','I mended the belt on the mill drive. Quiet as a watch now.');
  place('Hettie',BAKER,29.21,2.89,-145,'chat','No need to rush. The gate stays open until the last train.');
  place('Mrs Vale',STEWARD,28.2,2.79,1,'book','I keep a ledger of every family on this street. I’ve room for one more.');
  place('Wynn',OPERATOR,36.27,-2.99,148,'chat','Take the high road beyond the gate. You can see the whole valley.',3);
  place('Gus',PORTER,-5.3,-3.24,65,'case','I can hear those hooves from the other side of the square.');
  place('Una',STEWARD,-4.31,-2.99,174,'chat','Lunch at the Trading Rooms if I finish in time.',26);
  place('Sid',OPERATOR,-11.95,2.72,-76,'wave','Look for the crossing beside the oaks.',29);
  place('Pia',BAKER,-17.66,-2.9,97,'bread','My sister runs the market stall under the yellow awning.',12);
  walk('Benji',PORTER,-16,.64,4,.74,.255,'crate','The box is heavier than it looks.');
  walk('Ash',OPERATOR,-13,-1.11,31,-1.05,.709,'case','I’m heading for the train. Heard the big city is hiring.',19);
  walk('Ola',STEWARD,7.96,.72,34,.86,.077,'book','Kaya’s last letter had no return address. Try the Forum.',7);
  walk('Barlow',PORTER,8.42,2.29,25.4,2.31,.818,'idle','The court fountains are running again. You should see them.',50);
  walk('Reed',OPERATOR,10.1,-2.23,31.39,-2.08,.331,'idle','Someone said the path behind the falls is clear now.',17);
  walk('Lula',BAKER,12.14,-.16,42.5,-.09,.772,'bread','I promised the night watch something warm.');
  walk('Sami',STEWARD,23.3,1.03,43.1,.92,.21,'idle','If you’re going east, stop at the summer house for me.',4);
  walk('Milo',OPERATOR,23.12,1.96,42.8,1.72,.227,'idle','The lamp above my bunk keeps flickering. Try sleeping through that.');
  walk('Oz',PORTER,-23.42,1.97,2.02,2.07,.662,'case','My tools are still on the far side of the lake.',6);
  walk('Faye',STEWARD,-31.27,-2.04,-2.53,-2.05,.446,'book','The lamplighter said I could borrow the spare key.',13);
  walk('Jude',PORTER,-38.36,.2,-12.9,.14,.827,'crate','Got my shift at the yard today.',27);
  walk('Ira',BAKER,-33,.92,-13.9,1.17,.551,'idle','Take a bellflower for the memorial.',28);
  place('Ollie',OPERATOR,41.67,-2.81,45,'chat','The shift whistle is just beyond the gate. I’ll cover my ears.',2);
  place('Joss',STEWARD,42.45,-2.17,-128,'wave','That way to the summit. Take a coat.',3);
  place('Henri',PORTER,39.89,2.97,-113,'case','Last day at the works. I’m riding east at sunset.',19);

  // Pedestrians use the central aisle and their own strip behind each bench.
  level=squareY;
  place('Mae',BAKER,-51.3,-25.23,9,'bread','Try the cinnamon loaf. The crust keeps well on a long journey.');
  place('Pip',OPERATOR,-51.52,-24.37,-56,'chat','The boys down at the mill ordered twenty loaves. Twenty!');
  place('Cleo',STEWARD,-50.96,-21.75,3,'book','If anyone asks, my stall takes old rail tokens.');
  place('Lev',PORTER,-52.2,-20.97,-23,'crate','Mind the nails. I’ve still got a few lids to put on.');
  place('Alva',BAKER,-51.32,-15.86,-8,'chat','I know that horse. It once ate half my apples.');
  place('Soren',OPERATOR,-52.24,-14.92,-51,'wave','You should try the training lanes. No shame in a practice run.',16);
  place('Frida',STEWARD,-51.22,-11.98,13,'case','I’ll take one of those ribbons, please.');
  place('Phil',PORTER,-52.13,-12.22,15,'chat','That clock loses exactly four seconds in the rain.');
  place('Lena',BAKER,-62.55,-20.43,43,'wave','A second shift? I only just finished the first.');
  place('Dove',STEWARD,-61.35,-19.58,-158,'chat','They’re reading the old names in the yard tonight.',27);
  place('Drew',PORTER,-62.36,-16.91,-11,'case','My brother taught me to read that clock.');
  place('Johann',OPERATOR,-61.27,-16.76,148,'chat','Those benches fill up when the bell rings.');
  place('Cora',BAKER,-59.8,-23.58,-4,'bread','Thick porridge, dark sugar. That’s what you need before a trial.',27);
  place('Tess',STEWARD,-58.68,-24.04,163,'chat','I keep looking for a familiar face in every carriage.');
  place('Anton',OPERATOR,-57.8,-12.04,78,'book','My father laid the flagstones in this square.');
  place('Bess',PORTER,-58.23,-11.1,-69,'chat','I counted every stone out to the garden once.',28);
  walk('Liam',OPERATOR,-61.15,-17.78,-45.5,-17.68,.718,'idle','That brass handle in the mill is polished by a hundred hands.');
  walk('Anya',BAKER,-61.74,-19.03,-47.5,-19.04,.112,'bread','There’s always a hot roll left for the last shift.').b[2]=26.98;
  walk('Dee',STEWARD,-56.52,-26.4,-56.37,-9.81,.804,'case','They planted the garden after the flood.',28);
  walk('Hale',PORTER,-53.46,-26.18,-53.39,-10.25,.319,'idle','Want a shortcut to the platform? Look for the water tower.',19);
  walk('Elle',STEWARD,-59.93,-25.92,-59.81,-12.03,.719,'book','I’m collecting signatures for a new clock face.');
  walk('Nick',PORTER,-62.2,-25.83,-62.25,-20.96,.435,'crate','This one came in on the early train.');

  level=27.572;
  place('Tia',STEWARD,-10.91,-25.31,27,'book','People bring me letters with no address. Somehow we work it out.');
  place('Basil',PORTER,-11.55,-28.11,-80,'case','I think that parcel’s mine. Will you check the label?');
  place('Glenn',OPERATOR,-12.46,-29.87,43,'chat','I collect spare gears. You never know when one will fit.');
  place('Fenn',BAKER,-11.03,-22.62,-174,'wave','If it’s jam you’re after, ask for the plum jar.');
  walk('Lou',STEWARD,-12.22,-24.96,-12.3,-30.91,.512,'idle','There are still two letters waiting for Ren.',12);

  // The two decks use the same setbacks. No actor crosses a platform door.
  level=48.465;
  for(const [centre,crew] of [[16.5,['Stan','Emil','Nora','Cara','Jory','Wren','Hana','Kir','Levi','Mack']],
    [551.9,['Amos','Sofia','Nico','Tali','Teal','Zora','Opal','Willa','Paul','Sol']]]) {
    const east=centre>100;
    const stop=east?19:20;
    place(crew[0],OPERATOR,centre-3.09,-68.59,39,'case',east?'The westbound train is my last chance home.':'Going east? The lake looks like glass from up here.',stop);
    place(crew[1],STEWARD,centre-4.04,-68.31,-16,'book',east?'I have a ticket but I can’t find my seat.':'There’s a tea service at the far end of the carriage.');
    place(crew[2],BAKER,centre-7.94,-67.34,-111,'bread',east?'My cousin is waiting in the west.':'One pastry for the driver, two for me.');
    place(crew[3],PORTER,centre-8.43,-68.56,51,'chat',east?'I’d trade all this marble for the smell of the mills.':'No luggage on the line, please.');
    place(crew[4],OPERATOR,centre+5.76,-67.32,-99,'wave',east?'You just missed the mail train.':'These signals change fast. Keep an eye on the gates.');
    place(crew[5],STEWARD,centre+8.38,-68.64,3,'case',east?'I can carry the little case myself.':'Let the passengers off first.');
    place(crew[6],BAKER,centre+9.49,-68.54,198,'chat',east?'It’ll be dark when we reach the village.':'They serve our bread on the Limited.');
    place(crew[7],PORTER,centre-11.52,-68.18,39,'crate',east?'A box of spare parts for the foundry.':'Twelve parcels. Eleven tags.');
    walk(crew[8],PORTER,centre-12.17,-67.66,centre-2.81,-67.71,.207,'case',east?'The porters at the next stop will help you.':'Last call for luggage.');
    walk(crew[9],OPERATOR,centre+2.91,-68.03,centre+12.48,-68.14,.323,'idle',east?'The rails hum a little before you see the train.':'Mind the yellow edge. It’s a long way down.');
  }

  level=7.65;
  place('Elio',OPERATOR,260.24,-2.28,22,'wave','Look down. You can see the ripples through the rails.');
  place('Devi',STEWARD,261.35,-2.76,145,'book','The map says the lake is shrinking. I don’t believe a word of it.');
  place('Moss',PORTER,258.01,2.24,-43,'crate','If this goes in, it stays in.');
  walk('Lio',BAKER,256.9,1.56,271.81,1.72,.314,'idle','Not long now. I count the posts to pass the time.');
  walk('Jin',PORTER,261.79,-1.55,282.52,-1.47,.705,'case','Wind’s picking up. Keep your hat on.').b[2]=8.08;
  place('Remy',STEWARD,465.31,2.34,-111,'book','I’m drawing the towers from here. The light’s better on the water.');
  place('Pete',PORTER,466.06,1.45,138,'chat','First time in the city? Follow the rails to the Forum.',7);
  place('Nat',OPERATOR,463.88,-2.17,125,'wave','Spare rope? I’m down to my last knot.');
  walk('Alix',BAKER,451.02,-1.08,466.14,-1.53,.347,'bread','It’s a long walk to sell a pie.');

  // Meridian. The skyline has a busy crossing rather than a single file of
  // extras. Streams use different speeds and turn on their own schedules.
  level=12.62;
  place('Macy',STEWARD,510.87,-2.79,62,'wave','Welcome to Meridian. Keep your ticket. They check it twice.');
  place('Ari',PORTER,511.79,-1.74,219,'case','I’m trying to find the bronze doors.',8);
  place('Angel',OPERATOR,519.15,3.13,-84,'book','They’ve moved the exhibits again. The stairs are still there.',25);
  walk('Cass',STEWARD,505.28,-2.14,533.62,-1.96,.571,'idle','You can see the glass roof long before you reach the station.',20).a[2]=12.25;
  walk('Rin',BAKER,506.64,1.84,526.17,1.93,.237,'bread','A fresh delivery for the archive.');
  walk('Max',PORTER,509.74,3.81,540.17,3.63,.822,'crate','These plinths came from the west quarry.');
  walk('Ezra',OPERATOR,513.74,-4.01,546.58,-3.83,.283,'case','My first week in the city and I’m still lost.');
  place('Hester',BAKER,530.33,6.01,-32,'chat','I’ll meet you by the fountain.');
  place('Leo',STEWARD,531.59,5.25,145,'book','They keep blueprints of every bridge in the library.',24);
  place('Will',OPERATOR,545.84,-4.62,65,'wave','Turn before the fountain for the radio rooms.',15);
  place('Rina',STEWARD,546.83,-3.76,184,'chat','I can hear the music all the way out here.');
  walk('Etta',BAKER,534.92,1.14,572.95,.93,.202,'bread','If you see my brother at the studio, tell him not to skip lunch.',14);
  walk('Dora',PORTER,544.16,-1.34,568.79,-1.12,.826,'crate','A crate for the silver kitchen.',47);
  walk('Solomon',STEWARD,547.94,3.08,575.02,3.46,.211,'idle','Did you see that little tilt in the gold ring?');
  walk('Marc',OPERATOR,558.1,-5.25,579.15,-5.72,.681,'case','There’s a loose bolt in the broadcast tower.');
  place('Ava',BAKER,559.21,4.44,-72,'bread','Even the bakers here wear their Sunday best.');
  place('Theo Bell',STEWARD,560.18,3.77,142,'chat','A minute in front of the camera feels like an hour.',14);
  place('Bo',PORTER,571.19,-6.81,53,'crate','All the way up the grand stair with this thing.',25);
  place('Suri',OPERATOR,572.16,-6.48,153,'wave','Can you give him a little room?');

  place('Pearl',STEWARD,584.3,5.51,-11,'chat','A reception in the rotunda. That means more overtime.',24);
  place('Matteo',OPERATOR,585.4,5.17,144,'case','I’m saving a seat for my mother at the parade.',48);
  place('Astrid',BAKER,589.85,-4.68,-49,'wave','Try the rose jam while it lasts.');
  place('Perry',STEWARD,590.68,-5.66,104,'book','You can see the clouds move in the polished floor.');
  place('Martin',PORTER,591.65,-5.11,-157,'chat','You have to buff every one of these circles by hand.');
  place('Linnet',STEWARD,596.92,5.68,-137,'case','I’ve got a trunk arriving on the next train.',20);
  place('Eva',OPERATOR,595.73,5.19,21,'chat','The training hall tests your timing before your strength.',16);
  place('Zed',PORTER,597.78,-3.84,-34,'crate','Keep an eye on the brass edge. It catches a wheel.');
  place('Finn',BAKER,599.08,-4.37,147,'idle','It’s the biggest ring I’ve ever seen.');
  place('Dalia',STEWARD,599.51,-5.21,116,'book','If you stand in the right spot, you can see straight through the arch.');
  place('Nia',STEWARD,604.35,6.43,-64,'wave','This way for the Reviewing Stand.',51);
  place('Ines',BAKER,605.71,5.39,137,'chat','They asked me for nine dozen rolls by noon.');
  place('Cian',OPERATOR,607.34,-7.71,62,'case','Move that brass rail an inch and the whole room looks different.');
  place('Ned',PORTER,608.34,-6.53,-136,'chat','We work nights to get the court ready in time.',50);
  walk('Zuri',BAKER,570.65,2.44,604.1,2.3,.143,'bread','Nothing left but cherry. That’s my favourite anyway.');
  walk('Mina',STEWARD,575.41,3.54,602.69,3.39,.695,'idle','We have a reservation for two in the breakfast room.',47);
  walk('Abe',PORTER,582.28,-1.37,610.73,-1.45,.258,'case','Don’t leave your coat at the station.');
  walk('Anil',OPERATOR,578.56,-2.19,610.19,-2.34,.167,'idle','There’s fresh water on the far side of the square.');
  walk('Odin',PORTER,580.23,-3.14,605.43,-3.23,.698,'crate','The bell from the arena carries all the way up here.',10);
  walk('Elin',STEWARD,587.14,.14,617.28,.25,.838,'book','You can borrow this if you bring it back to the library.',24);
  walk('Toby',OPERATOR,594.04,8.73,624.62,8.84,.293,'idle','I run this route every morning before work.');
  walk('Marthe',BAKER,594.22,-9.1,618.64,-8.81,.229,'case','The formal hall is always too quiet for me.');
  walk('Ronan',OPERATOR,589.21,-9.3,589.1,8.13,.757,'idle','Take a moment and listen. The whole floor hums.');
  walk('Fern',STEWARD,595.61,-9.22,595.74,9.42,.77,'case','I come back here at sunset to watch the columns turn gold.');
  walk('Yasmin',STEWARD,601.14,-9.72,601.35,9.22,.302,'idle','I keep losing people at this crossing.');
  walk('Jae',PORTER,602.94,-9,602.82,8.91,.215,'crate','These flowers came off the morning train.');
  walk('Kori',BAKER,610.94,1.36,581.67,1.22,.184,'bread','I have enough for the whole cast.');
  walk('Marta',STEWARD,613.11,-9.68,613.19,8.73,.71,'book','They’ll open the side doors at the interval.');
  walk('Lyle',PORTER,613.19,4.4,647.45,4.59,.856,'case','Platform three? I haven’t seen a sign yet.');
  walk('Cleo North',OPERATOR,602.68,-4.83,640.8,-4.83,.782,'idle','Can you believe there’s a whole building below those flowers?',21);
  walk('Julie',BAKER,605.42,-5.99,644.5,-6.63,.783,'bread','One last delivery. Then I’m watching the fountains.',50);

  place('Ross',PORTER,620.23,3.17,40,'case','Mind the revolving doors up ahead.');
  place('Vivi',STEWARD,621.23,3.79,-143,'chat','I’ll meet you inside the hall, under the round light.');
  place('Hayes',OPERATOR,625.47,-5.07,57,'book','I’m drawing up a new timetable for the shuttle.');
  place('Tanya',STEWARD,626.36,-4.24,-147,'wave','Is that really you? I thought you’d gone back west.');
  place('Addie',BAKER,632.11,6.17,-36,'chat','The butter melts before I get to the kitchen.');
  place('Colin',PORTER,633.12,5.45,149,'crate','Careful with the glaze on those jars.');
  place('Tomas',OPERATOR,637.96,-4.96,-72,'case','I’m due at the hangar by sundown.',52);
  place('Ori',STEWARD,638.31,-6.21,103,'wave','That’s the last of the flight crew.');
  place('Misha',PORTER,641.38,3.58,11,'chat','No one expects a porter to play the piano.');
  place('Lana',BAKER,642.47,3.8,192,'bread','He plays in the canteen after hours. Ask him!',44);
  walk('Rico',STEWARD,620.18,1.34,643.77,1.11,.363,'book','They preserve all the old flight plans in the rotunda.',24);
  walk('Maeve',BAKER,626.65,-1.86,650.07,-1.57,.86,'case','There’s a hidden mirror in the suite.',66);
  walk('Pilar',OPERATOR,633.02,-9.6,633.18,9.73,.173,'idle','My shift starts at the first note of the march.');
  walk('Giles',PORTER,639.76,-9.03,639.63,9.16,.821,'crate','I’m trying to keep these apples upright.');
  walk('Demi',STEWARD,644.83,-9.47,644.62,9.71,.339,'idle','I used to sneak up to the gallery for the view.',9);
  place('Otta',STEWARD,519.05,31.62,50,'wave','Keep to the right on the spiral stair.');
  place('Devin',OPERATOR,520.02,32.41,-142,'book','Every step has a brass strip worn thin in the middle.');
  place('Silas',PORTER,522.28,34.33,106,'case','I came to return a book and stayed all afternoon.');
  level=12.698;
  place('Kira',STEWARD,517.99,54.23,-26,'book','The old maps are filed under the year the water rose.');
  place('Alex',OPERATOR,519.07,53.58,116,'chat','I’m looking for a map that shows the valley before the dam.');
  place('Amber',STEWARD,522.17,55.14,171,'wave','If you hear the clock, it’s time to close the reading room.');

  level=12.652;
  place('Kade',OPERATOR,597.69,-93.49,8,'wave','The horses are restless today. Give them room to turn.');
  place('Flora',BAKER,596.44,-92.99,137,'bread','Remember to eat before you go in.');
  place('Eden',STEWARD,595.59,-92.27,-53,'chat','I’d rather listen to the crowd from out here.');
  place('Wei',PORTER,602.77,-94.01,31,'crate','The drivers want clean water at the finish.');
  place('Zane',OPERATOR,603.73,-93.14,-144,'idle','First time seeing a chariot up close?',49);
  place('Mavis',STEWARD,594.87,-104.14,21,'book','The programme folds into a little fan.');
  place('Gene',BAKER,596.02,-103.51,-159,'chat','Don’t crease the middle. I want to save mine.');
  place('Noor',STEWARD,604.24,-105.88,-23,'case','Make sure you’re seated before the first lap.');
  place('Rae',PORTER,605.38,-106.04,173,'chat','The sound of the crowd comes through the floor.');
  place('Arielle',OPERATOR,596.97,-111.02,102,'wave','Follow the rail to the stand. You can see every turn.',51);
  place('Niall',STEWARD,602.11,-113.11,-44,'book','The names on the list keep changing.');
  walk('Beau',PORTER,598.12,-91.77,598.21,-113.37,.23,'case','The wheels have fresh bearings this morning.');
  walk('Hope',BAKER,598.91,-96.48,598.97,-115.63,.653,'idle','I can hear my family in the stands.');
  walk('Aya',STEWARD,601.48,-92.3,601.39,-115.51,.183,'case','The flower beds are new this year.');
  walk('Rob',OPERATOR,602.31,-95.95,602.44,-112.79,.882,'idle','I never get tired of this walk.');
  walk('Clare',STEWARD,595.55,-108.58,605.83,-108.48,.432,'idle','The fountain starts at the first cheer.',50);
  level=12.636;
  place('Frank',PORTER,515.79,-134.11,8,'crate','Spare parts for the left rotor. Heavy little things.');
  place('Nile',OPERATOR,517.11,-134.31,149,'chat','I’ll sign for those. Put them beside the hangar.');
  place('Snow',STEWARD,518.14,-128.51,-72,'book','See the seat by the window? That one’s yours.');
  place('Teri',OPERATOR,494.09,-134.93,93,'case','I could service these fans blindfolded.');
  walk('Buzz',PORTER,516.91,-138.34,517.12,-119.08,.677,'idle','The paint on the runway is still wet.');
  level=12.708;
  place('Bert',BAKER,631.99,57.24,82,'bread','Take the one with the golden crust.');
  place('Olive',STEWARD,637.56,64.86,-98,'book','The table by the window is quieter.');
  place('Kip',OPERATOR,629.81,62.15,-32,'chat','Another helping? There’s plenty left.');
  place('Lucy',BAKER,623.33,62.04,130,'wave','Tea or coffee? We still have both.');
  return residents;
}
