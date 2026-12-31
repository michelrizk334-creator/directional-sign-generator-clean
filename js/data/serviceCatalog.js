// Legacy field order matches the original placement order from the route outwards.
export const services=[
  ["519","airport","Airport"],["530","mosque","Mosque"],["531","crescent","Crescent"],
  ["532","fuel","Fuel station"],["533","repair","Repair service"],["534","lodging","Lodging"],
  ["535","restaurant","Restaurant"],["536","refreshments","Refreshments"],
  ["537","hospital","Hospital"],["538","picnic","Picnic area"],["539","camping","Camping"],["540","telephone","Telephone"],["541","seatbelt","Seat belt"]
].map(([code,field,name])=>({code,field,name}));

