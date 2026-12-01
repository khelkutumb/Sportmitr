export type PageKey="sports"|"live"|"upcoming"|"results"|"tournaments"|"athletes"|"teams"|"records"|"rankings"|"news"|"articles"|"calendar"|"achievements"|"compare"|"favourites"|"notifications"|"about"|"contact"|"privacy"|"terms"|"disclaimer";
export const pageDetails:Record<PageKey,{title:string;description:string}>={
sports:{title:"All sports",description:"Explore team and individual sports, from Indian favourites to global competitions."},
live:{title:"Live scores",description:"Follow live action with match timelines and sport-specific scoreboards."},
upcoming:{title:"Upcoming matches",description:"Find fixtures, start times and the sports calendar."},
results:{title:"Recent results",description:"Browse completed matches and verified results."},
tournaments:{title:"Tournaments",description:"Explore competitions, seasons, formats, schedules and standings."},
athletes:{title:"Athletes",description:"Discover athlete profiles, career timelines, statistics and achievements."},
teams:{title:"Teams",description:"Explore teams, squads, histories and competition records."},
records:{title:"Records",description:"Explore verified world, national, tournament and individual records."},
rankings:{title:"Rankings",description:"Follow official rankings with their governing source and update date."},
news:{title:"Sports news",description:"Find original reporting, explainers and analysis from the Sportmitr editorial desk."},
articles:{title:"Stories & analysis",description:"Read athlete profiles, match analysis, previews, reviews and sports history."},
calendar:{title:"Sports calendar",description:"See upcoming competitions and important dates across sports."},
achievements:{title:"Achievements",description:"Celebrate Indian and international sporting milestones."},
compare:{title:"Compare athletes & teams",description:"Compare like-for-like performances using sport-appropriate statistics."},
favourites:{title:"Your favourites",description:"Keep the athletes, teams, sports and competitions you follow in one place."},
notifications:{title:"Notifications",description:"Manage reminders and updates for the sports and people you follow."},
about:{title:"About Sportmitr",description:"A sports companion built to make sports easier to discover and follow."},
contact:{title:"Contact",description:"Reach the Sportmitr team with feedback, corrections and partnership enquiries."},
privacy:{title:"Privacy",description:"How Sportmitr will handle account information and user preferences."},
terms:{title:"Terms of use",description:"The terms that apply when using Sportmitr."},
disclaimer:{title:"Disclaimer",description:"Information provenance, availability and data accuracy notes."}
};