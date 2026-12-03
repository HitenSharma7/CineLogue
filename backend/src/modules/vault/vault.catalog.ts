import type { VaultMediaType } from "./vault.types";

export interface VaultCatalogEntry {
  title: string;
  year: number;
  type: VaultMediaType;
  featured?: boolean;
}

export const vaultCatalog: Record<string, VaultCatalogEntry[]> = {
  "forgotten-gems": [
    ["The Fall",2006,"movie"],["A Ghost Story",2017,"movie"],["The Vast of Night",2019,"movie"],["Leave No Trace",2018,"movie"],["The Rider",2017,"movie"],
    ["Sound of Metal",2019,"movie"],["Paterson",2016,"movie"],["Columbus",2017,"movie"],["The Station Agent",2003,"movie"],["Short Term 12",2013,"movie"],
    ["The Lunchbox",2013,"movie"],["Mass",2021,"movie"],["The Peanut Butter Falcon",2019,"movie"],["The Secret of Kells",2009,"movie"],["The Farewell",2019,"movie"],
    ["Detectorists",2014,"series"],["Rectify",2013,"series"],["Halt and Catch Fire",2014,"series"],["Reservation Dogs",2021,"series"],["Somebody Somewhere",2022,"series"],
    ["Patriot",2015,"series"],["The Leftovers",2014,"series"],["Undone",2019,"series"],["Station Eleven",2021,"series"],["The OA",2016,"series"]
  ].map(([title,year,type],i)=>({title:String(title),year:Number(year),type:type as VaultMediaType,featured:i===0})),
  "cult-classics": [
    ["Donnie Darko",2001,"movie"],["The Big Lebowski",1998,"movie"],["Office Space",1999,"movie"],["Fight Club",1999,"movie"],["Trainspotting",1996,"movie"],
    ["The Rocky Horror Picture Show",1975,"movie"],["Heathers",1988,"movie"],["Clerks",1994,"movie"],["Repo Man",1984,"movie"],["This Is Spinal Tap",1984,"movie"],
    ["The Warriors",1979,"movie"],["Eraserhead",1977,"movie"],["The Thing",1982,"movie"],["Blade Runner",1982,"movie"],["Dazed and Confused",1993,"movie"],
    ["Twin Peaks",1990,"series"],["Freaks and Geeks",1999,"series"],["Spaced",1999,"series"],["Firefly",2002,"series"],["Community",2009,"series"],
    ["The Prisoner",1967,"series"],["Utopia",2013,"series"],["The IT Crowd",2006,"series"],["Dark",2017,"series"],["Mr. Robot",2015,"series"]
  ].map(([title,year,type],i)=>({title:String(title),year:Number(year),type:type as VaultMediaType,featured:i===0})),
  "psychological-mind-games": [
    ["Mulholland Drive",2001,"movie"],["Enemy",2013,"movie"],["Perfect Blue",1997,"movie"],["Shutter Island",2010,"movie"],["The Machinist",2004,"movie"],
    ["The Lighthouse",2019,"movie"],["Black Swan",2010,"movie"],["Memento",2000,"movie"],["Coherence",2013,"movie"],["Primer",2004,"movie"],
    ["The Game",1997,"movie"],["Persona",1966,"movie"],["Cure",1997,"movie"],["The Killing of a Sacred Deer",2017,"movie"],["I'm Thinking of Ending Things",2020,"movie"],
    ["Severance",2022,"series"],["Mr. Robot",2015,"series"],["Dark",2017,"series"],["The Sinner",2017,"series"],["Sharp Objects",2018,"series"],
    ["Homecoming",2018,"series"],["The Devil's Hour",2022,"series"],["Behind Her Eyes",2021,"series"],["Maniac",2018,"series"],["The Third Day",2020,"series"]
  ].map(([title,year,type],i)=>({title:String(title),year:Number(year),type:type as VaultMediaType,featured:i===0})),
  "beyond-borders": [
    ["Cinema Paradiso",1988,"movie"],["Amélie",2001,"movie"],["The Lives of Others",2006,"movie"],["City of God",2002,"movie"],["Roma",2018,"movie"],
    ["Another Round",2020,"movie"],["The Hunt",2012,"movie"],["Portrait of a Lady on Fire",2019,"movie"],["The Worst Person in the World",2021,"movie"],["Shoplifters",2018,"movie"],
    ["The Secret in Their Eyes",2009,"movie"],["Incendies",2010,"movie"],["A Separation",2011,"movie"],["The Handmaiden",2016,"movie"],["The Great Beauty",2013,"movie"],
    ["Dark",2017,"series"],["Gomorrah",2014,"series"],["Borgen",2010,"series"],["Babylon Berlin",2017,"series"],["Pachinko",2022,"series"],
    ["Kingdom",2019,"series"],["Lupin",2021,"series"],["Money Heist",2017,"series"],["Call My Agent!",2015,"series"],["My Brilliant Friend",2018,"series"]
  ].map(([title,year,type],i)=>({title:String(title),year:Number(year),type:type as VaultMediaType,featured:i===0})),
  "hidden-asian-cinema": [
    ["A Brighter Summer Day",1991,"movie"],["Yi Yi",2000,"movie"],["Chungking Express",1994,"movie"],["In the Mood for Love",2000,"movie"],["Burning",2018,"movie"],
    ["Memories of Murder",2003,"movie"],["The Wailing",2016,"movie"],["Shoplifters",2018,"movie"],["Drive My Car",2021,"movie"],["The Lunchbox",2013,"movie"],
    ["Tumbbad",2018,"movie"],["Super Deluxe",2019,"movie"],["Kumbalangi Nights",2019,"movie"],["A Sun",2019,"movie"],["Decision to Leave",2022,"movie"],
    ["Reply 1988",2015,"series"],["My Mister",2018,"series"],["Signal",2016,"series"],["Move to Heaven",2021,"series"],["Kingdom",2019,"series"],
    ["The Glory",2022,"series"],["Pachinko",2022,"series"],["Alice in Borderland",2020,"series"],["Misaeng",2014,"series"],["Midnight Diner",2009,"series"]
  ].map(([title,year,type],i)=>({title:String(title),year:Number(year),type:type as VaultMediaType,featured:i===0})),
  "the-uncomfortable-truth": [
    ["Come and See",1985,"movie"],["The Act of Killing",2012,"movie"],["The Look of Silence",2014,"movie"],["12 Years a Slave",2013,"movie"],["The Zone of Interest",2023,"movie"],
    ["The Florida Project",2017,"movie"],["Hotel Rwanda",2004,"movie"],["City of God",2002,"movie"],["Spotlight",2015,"movie"],["The White Ribbon",2009,"movie"],
    ["Requiem for a Dream",2000,"movie"],["The Hunt",2012,"movie"],["Persepolis",2007,"movie"],["Capernaum",2018,"movie"],["The Salesman",2016,"movie"],
    ["When They See Us",2019,"series"],["Chernobyl",2019,"series"],["Unbelievable",2019,"series"],["Dopesick",2021,"series"],["Maid",2021,"series"],
    ["The Wire",2002,"series"],["Years and Years",2019,"series"],["I May Destroy You",2020,"series"],["The Handmaid's Tale",2017,"series"],["Black Bird",2022,"series"]
  ].map(([title,year,type],i)=>({title:String(title),year:Number(year),type:type as VaultMediaType,featured:i===0})),
  "masterpieces-of-animation": [
    ["Spirited Away",2001,"movie"],["Grave of the Fireflies",1988,"movie"],["The Tale of the Princess Kaguya",2013,"movie"],["Akira",1988,"movie"],["Perfect Blue",1997,"movie"],
    ["The Iron Giant",1999,"movie"],["WALL-E",2008,"movie"],["Spider-Man: Into the Spider-Verse",2018,"movie"],["Fantastic Mr. Fox",2009,"movie"],["Persepolis",2007,"movie"],
    ["The Red Turtle",2016,"movie"],["Song of the Sea",2014,"movie"],["Wolfwalkers",2020,"movie"],["Paprika",2006,"movie"],["Your Name.",2016,"movie"],
    ["Arcane",2021,"series"],["Avatar: The Last Airbender",2005,"series"],["Over the Garden Wall",2014,"series"],["Samurai Jack",2001,"series"],["Primal",2019,"series"],
    ["BoJack Horseman",2014,"series"],["The Midnight Gospel",2020,"series"],["Blue Eye Samurai",2023,"series"],["Scavengers Reign",2023,"series"],["Love, Death & Robots",2019,"series"]
  ].map(([title,year,type],i)=>({title:String(title),year:Number(year),type:type as VaultMediaType,featured:i===0}))
};
