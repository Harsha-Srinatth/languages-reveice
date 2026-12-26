import { Q, flow, steps, table, vs, bars, layers } from '../kit.js';

export default [
  Q('ticket-sale', 'Design the ticket sale for a concert: 50,000 seats, and 2 million people at 10 o’clock.',
    'Put a waiting room in front, and let in only as many people as the system can serve. A seat is held for some minutes, and the database makes sure that it is sold once.',
    ['Start with numbers. 2 million people who reload every 5 seconds are 400,000 requests per second. But only 50,000 sales happen. So protect the small sale from the huge crowd.',
      'The waiting room is a simple page from the CDN. Each person gets a place in the queue and a signed pass when it is their turn. The rest of the system never sees the crowd.',
      'To hold a seat: `UPDATE seats SET held_by = …, held_until = now() + 8 minutes WHERE id = … AND (free OR held_until < now())`. One changed row means it is yours. The seat map may be a few seconds old, but the hold must be exact. Name this difference: reading may be old, selling may not.'],
    flow([['2 million', 'CDN waiting room'], ['500 per second', 'signed pass'], ['Hold a seat', '8 minutes'], ['Pay', 'with idempotency key'], ['Sold', 'or free again']]),
    ['Which data must be exact at every moment?', 'Who holds a seat', 'The number of people waiting', 'The colours on the seat map', 'If two people hold the same seat, one of them stands at the door without a place.'],
    `Hold      UPDATE … WHERE seat is free or the hold has run out
Pay       same key for repeated clicks
Confirm   only if the hold is still mine
Release   nothing to do: old holds do not count`),
  Q('ride-matching', 'Design the part of a taxi app that finds a driver nearby.',
    'Divide the map into small cells, and keep the drivers of each cell in memory. For a rider, look only at the own cell and the ones around it.',
    ['Numbers first: 500,000 drivers who send their place every 4 seconds are 125,000 writes per second. An old place is worth nothing, so memory (Redis) is right, and a database for each point is wrong.',
      'Cells such as H3 or geohash turn a place into a short text. Looking for "distance < 2 km" for all drivers would compare each one. With cells, you look at a few dozen.',
      'Two riders must not get the same driver. So the driver is reserved in one atomic step for about 10 seconds, until the answer comes. If the answer is no, take the next one. The nearest in a straight line is not always the best: a river may lie between. Sort the best 10 by real driving time.'],
    flow([['Drivers', 'place every 4 s'], ['Cell index', 'in memory'], ['Rider', 'own cell and neighbours'], ['Best 10', 'by driving time'], ['Reserve one', '10 seconds']]),
    ['Why look at the neighbour cells too?', 'The nearest driver may be just across the border', 'To have a reserve if a server fails', 'Because cells are often empty at night', 'A rider at the edge of a cell can be 20 metres away from a driver in the next one.'],
    `drivers:cell:89618928  ->  { d17, d93, d204 }        expires after 15 s
find(rider):
  cells  = cell(rider) + ring(cell, 1)
  near   = top 10 by straight distance
  sorted = by driving time
  reserve(first)  SET driver:d17:busy ride42 NX EX 10`),
  Q('notifications', 'Design a service that sends push, email and SMS for a whole company.',
    'Take the message, save it, and put it into a queue for each channel. Workers send it and try again. Before that, check whether the person wants it at all.',
    ['One queue for each channel keeps problems apart. If the SMS company is slow, emails still go out. Important messages, such as login codes, get their own fast lane, so that a marketing mail to 5 million people does not block them.',
      'The queue can deliver twice. So each message gets an id such as `order-42-shipped`, and the worker checks it first. Nobody likes three SMS for one parcel.',
      'Also needed: limits per person ("at most 3 per day"), quiet hours in the time zone of the person, unsubscribing, templates in several languages, and a second provider in case the first one fails. Measure the time from the event to the phone, not only "sent".'],
    flow([['Event', 'order shipped'], ['Rules', 'wanted? quiet hours?'], ['Queues', 'push, email, SMS'], ['Workers', 'retry, no doubles'], ['Provider', 'second one ready']]),
    ['A marketing mail goes to 5 million people. How do login codes still arrive in seconds?', 'They have their own queue and workers', 'They are sorted by time in the same queue', 'They are sent twice', 'In one shared queue, they would wait behind millions of others.'],
    `POST /messages
{ "id": "order-42-shipped",      // the same id is sent only once
  "to": "user-7",
  "template": "shipped",
  "kind": "important",           // or "marketing"
  "data": { "order": 42 } }`),
  Q('autocomplete-design', 'Design the suggestions of a search engine: 100,000 requests per second, answer in under 100 ms.',
    'Calculate the best 10 suggestions for each beginning in advance. While the user types, only read them, mostly from the CDN and from memory.',
    ['Split it in two. The slow way collects searches, counts them, and builds the lists every hour. The fast way only looks up "pun" and gets ten texts back.',
      'Short beginnings are asked most often. "a" to "zzz" are only about 18,000 keys, and can be kept everywhere, for example for 10 minutes in the CDN. Rare long beginnings are not stored at all.',
      'Help from the client: wait 100 ms after the last key, drop old answers, and remember what was already loaded. For news of today, add a small second list from the last few minutes, and mix both. And filter: suggestions must not show insults, private data, or something that only one single person has searched.'],
    vs(['Slow way, every hour', 'Collect searches', 'Count and filter', 'Build top 10 per beginning'], ['Fast way, each key press', 'CDN', 'then memory', 'under 100 ms']),
    ['Why not count the best suggestions when the request comes?', 'It would be too slow for 100,000 requests per second', 'The counts would be wrong', 'A CDN does not allow counting', 'The answer is almost the same for everyone, so calculate it once.'],
    `GET /suggest?q=pun         Cache-Control: max-age=600
key    "pun"
value  ["pune weather", "pune airport", "punjab news", …]   // ready-made
size   about 1 million beginnings × 500 bytes = 0.5 GB: fits in memory`),
  Q('video-platform', 'Design a video site like YouTube: upload, convert and watch.',
    'The upload goes directly to storage. Workers cut the video into short pieces and convert each into several qualities. The player loads the pieces from a CDN and chooses the quality itself.',
    ['Uploads must not run through your servers. Give the browser a signed address and let it send parts. If the connection breaks, only one part is lost.',
      'Because the video is cut, a hundred workers can convert one film at the same time. Each step puts a message into a queue. If a worker dies, another one takes the piece.',
      'The player measures the network and takes the next 4 seconds in 480p or 1080p. This is called adaptive streaming (HLS or DASH). Traffic is by far the largest cost. So convert popular videos into better formats (AV1), keep them close to the people, and convert rare videos only when somebody asks. View numbers may be late, so count them in batches.'],
    flow([['Upload', 'directly to storage'], ['Cut', 'pieces of 4 s'], ['Convert', 'many workers'], ['Playlist', 'list of all pieces'], ['Player', 'from the CDN']]),
    ['The network gets worse in the middle of a film. What happens?', 'The player takes the next pieces in a lower quality', 'The server converts the film again', 'The film starts from the beginning', 'All qualities are ready. The player chooses anew for each piece.'],
    `video-42/master.m3u8
  1080p.m3u8  -> 1080p/0001.m4s, 1080p/0002.m4s, …
  480p.m3u8   -> 480p/0001.m4s, …

1 hour of video = 900 pieces × 5 qualities = 4,500 small jobs`),
];
