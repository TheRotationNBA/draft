-- STAGED ONLY. Requires the existing invite-entitlement + fan competition schema.
-- Original Daily Fan Polls; no odds, wagers, prizes, prediction market or cash.
begin;
create table scope_fan_private.daily_poll_catalog(
 category text not null check(category in('NBA','NFL','MOVIES')),ordinal int not null check(ordinal between 0 and 29),
 poll_id text not null unique check(poll_id ~ '^(nba|nfl|movies)-(0[1-9]|[12][0-9]|30)-v1$'),
 question text not null check(length(question) between 4 and 180),choices jsonb not null check(jsonb_typeof(choices)='array' and jsonb_array_length(choices)=4),
 context text not null check(length(context) between 4 and 240),primary key(category,ordinal),unique(category,poll_id)
);
-- Stable original catalog v1 in exact frontend order. No factual/news claims.
insert into scope_fan_private.daily_poll_catalog(category,ordinal,poll_id,question,choices,context) values
('NBA',0,'nba-01-v1','You can build around one skill. What goes first?','["Elite shot creation","Rim protection","Playmaking vision","Two-way versatility"]'::jsonb,'A front office has to choose which advantage will shape the other four spots.'),
('NBA',1,'nba-02-v1','What makes a complete NBA star?','["Scoring at every level","Creating for teammates","Defending multiple positions","Consistency under pressure"]'::jsonb,'Different kinds of greatness help different roster constructions.'),
('NBA',2,'nba-03-v1','Your team has a final possession. What action do you call?','["Pick-and-roll","Isolation","Off-ball screen","Post touch"]'::jsonb,'The best choice depends on spacing, personnel and the defense''s coverage.'),
('NBA',3,'nba-04-v1','Which kind of rookie is most exciting?','["Ready-made starter","Raw athlete with upside","Skilled floor general","Versatile defensive wing"]'::jsonb,'Draft night is a choice between immediate help and long-range growth.'),
('NBA',4,'nba-05-v1','What would you prioritize with a mid-first-round pick?','["Highest upside","Best available skill","Position of need","Trade for a veteran"]'::jsonb,'The same draft slot can support very different timelines.'),
('NBA',5,'nba-06-v1','Which role deserves more appreciation?','["Screen setter","Point-of-attack defender","Rebounder","Secondary playmaker"]'::jsonb,'Some contributions become visible only when the team is missing them.'),
('NBA',6,'nba-07-v1','How would you construct a second unit?','["One lead scorer","Five balanced role players","Defense-first group","Young development lineup"]'::jsonb,'The bench can maintain an advantage, change the pace or prepare the future.'),
('NBA',7,'nba-08-v1','Which playoff adjustment matters most?','["Rotation discipline","Switching coverages","Shot selection","Managing pace"]'::jsonb,'A series rewards adapting without losing the team''s identity.'),
('NBA',8,'nba-09-v1','Which team identity is most fun to watch?','["Fast break and pace","Precise half-court sets","Physical defense","Creative isolation offense"]'::jsonb,'Styles create different rhythms and viewing experiences.'),
('NBA',9,'nba-10-v1','What is the biggest ingredient in a great team?','["Star chemistry","Depth","Coaching continuity","Roster flexibility"]'::jsonb,'No roster has unlimited resources, minutes or opportunities.'),
('NBA',10,'nba-11-v1','Choose the ideal defensive centerpiece.','["Mobile big","Elite rim protector","Switchable wing","Disruptive guard"]'::jsonb,'Protecting space, the basket and passing lanes requires different strengths.'),
('NBA',11,'nba-12-v1','What would improve the final minutes of a game?','["Fewer interruptions","Clearer reviews","More timeout strategy","Keep the current flow"]'::jsonb,'The end of a close game balances suspense with fairness and rhythm.'),
('NBA',12,'nba-13-v1','Which type of NBA video would you watch first?','["Film breakdown","Draft scouting","Trade analysis","Historic player profile"]'::jsonb,'Fans can explore the same sport through different lenses.'),
('NBA',13,'nba-14-v1','What makes a home arena special?','["Loud crowd","Distinct traditions","Great sightlines","Historic atmosphere"]'::jsonb,'The game experience extends beyond the box score.'),
('NBA',14,'nba-15-v1','What matters most when evaluating a young guard?','["Decision-making","Finishing","Shooting range","Defensive awareness"]'::jsonb,'Early skill evaluation should leave room for growth.'),
('NBA',15,'nba-16-v1','Which roster-building approach would you choose?','["Draft and develop","Consolidate for a star","Build through depth","Keep cap flexibility"]'::jsonb,'Build patiently or act now; every strategy has a different opportunity cost.'),
('NBA',16,'nba-17-v1','What is your favorite basketball matchup?','["Elite guards","Dominant bigs","Two-way wings","Deep, balanced teams"]'::jsonb,'Different matchups spotlight different problems for coaches.'),
('NBA',17,'nba-18-v1','Which skill translates best across NBA eras?','["Footwork","Passing","Shot touch","Defensive instincts"]'::jsonb,'The game changes, but fundamental craft keeps finding a place.'),
('NBA',18,'nba-19-v1','What should a player comparison explain first?','["Role","Skill set","Physical tools","Development curve"]'::jsonb,'A good comparison explains a basketball idea, not an exact career forecast.'),
('NBA',19,'nba-20-v1','If an expansion team had one priority, what would it be?','["Young core","Veteran leadership","Defensive identity","Future draft capital"]'::jsonb,'An expansion team must build its identity while keeping options open.'),
('NBA',20,'nba-21-v1','What makes a trade feel fair?','["Comparable talent","Matching team needs","Contract flexibility","Balanced future assets"]'::jsonb,'Fairness can look different from each team''s perspective.'),
('NBA',21,'nba-22-v1','Which aspect of team defense is hardest to master?','["Communication","Help rotations","Containment","Transition recovery"]'::jsonb,'Team defense is a coordinated puzzle, not a single highlight.'),
('NBA',22,'nba-23-v1','What should an NBA broadcast emphasize more?','["Tactical analysis","Player stories","Arena atmosphere","Stat context"]'::jsonb,'Broadcasts can teach, entertain or immerse the viewer.'),
('NBA',23,'nba-24-v1','Which team milestone is most memorable?','["A first playoff appearance","A dramatic series comeback","A franchise record","A championship celebration"]'::jsonb,'Fans remember progress and milestones in different ways.'),
('NBA',24,'nba-25-v1','What would you ask a GM during an offseason interview?','["Long-term vision","Player development plan","Roster fit","Decision-making process"]'::jsonb,'A thoughtful answer reveals more than a headline.'),
('NBA',25,'nba-26-v1','What would make a player profile more useful?','["Strengths and weaknesses","Film examples","Role and lineup fits","Growth history"]'::jsonb,'Player analysis improves when the reader can see the reasoning behind it.'),
('NBA',26,'nba-27-v1','Which skill would you develop first as a fictional coach?','["Decision-making","Movement without the ball","Team defense","Finishing"]'::jsonb,'Development is about choosing a foundation before chasing every improvement.'),
('NBA',27,'nba-28-v1','Which basketball era would you revisit for a night?','["1960s–1970s","1980s–1990s","2000s–2010s","Present-day game"]'::jsonb,'A night of basketball history can highlight how the sport''s styles evolved.'),
('NBA',28,'nba-29-v1','What makes a draft grade convincing?','["Value relative to pick","Fit with the team","Development potential","Clear explanation of risk"]'::jsonb,'A letter grade needs reasoning; it is not a guarantee.'),
('NBA',29,'nba-30-v1','Which NBA conversation could you have for hours?','["All-time skill debate","Franchise-building strategies","Coaching schemes","Prospect development"]'::jsonb,'The best sports debates make room for more than one defensible answer.'),
('NFL',0,'nfl-01-v1','What would you build around first in a new NFL franchise?','["Quarterback","Offensive line","Pass rush","Secondary"]'::jsonb,'A foundation determines where the next roster investments should go.'),
('NFL',1,'nfl-02-v1','Which offensive identity is your favorite?','["Precision passing","Power run game","Play-action attack","Creative spread"]'::jsonb,'Each identity asks a different question of the defense.'),
('NFL',2,'nfl-03-v1','What makes a quarterback impressive beyond statistics?','["Processing","Accuracy","Leadership","Pocket movement"]'::jsonb,'A quarterback is responsible for much more than a single box-score number.'),
('NFL',3,'nfl-04-v1','Which defensive role is most enjoyable to study?','["Edge rusher","Interior lineman","Cornerback","Linebacker"]'::jsonb,'Defenders solve the game at different depths and angles.'),
('NFL',4,'nfl-05-v1','When drafting a lineman, what matters most to you?','["Technique","Athletic movement","Versatility","Consistency"]'::jsonb,'A solid line can shape every part of an offensive or defensive plan.'),
('NFL',5,'nfl-06-v1','What should a team prioritize on third down?','["Protect the passer","Match coverage","Create yards after catch","Control the middle"]'::jsonb,'Third down brings the tension between execution and adjustment into focus.'),
('NFL',6,'nfl-07-v1','Which coaching trait do you admire most?','["Game planning","Teaching fundamentals","In-game adjustment","Player development"]'::jsonb,'Great coaching combines preparation with decisions under pressure.'),
('NFL',7,'nfl-08-v1','What type of NFL comeback is most satisfying?','["Defensive turnaround","Methodical drives","Unexpected player breakout","Late-game execution"]'::jsonb,'The most memorable comebacks often depend on more than one individual.'),
('NFL',8,'nfl-09-v1','Which draft prospect archetype intrigues you?','["Polished technician","Raw athlete","Versatile multi-role player","High-motor competitor"]'::jsonb,'Scouts balance what a player does now against what could develop.'),
('NFL',9,'nfl-10-v1','Which football unit deserves more fan attention?','["Offensive line","Special teams","Secondary","Defensive interior"]'::jsonb,'The less obvious units often create the conditions for a highlight.'),
('NFL',10,'nfl-11-v1','What makes a great football rivalry?','["History","Close games","Contrasting styles","Passionate fan bases"]'::jsonb,'Rivalries mean something different to each community.'),
('NFL',11,'nfl-12-v1','What makes a memorable stadium experience?','["Crowd noise","Tailgate traditions","Historic setting","Visual presentation"]'::jsonb,'The atmosphere helps define a fan''s memory of game day.'),
('NFL',12,'nfl-13-v1','Choose the ideal receiver archetype.','["Route technician","Deep threat","Physical catch specialist","Yards-after-catch creator"]'::jsonb,'Receivers excel at different jobs within an offense.'),
('NFL',13,'nfl-14-v1','Which running-back trait do you value most?','["Vision","Contact balance","Receiving ability","Pass protection"]'::jsonb,'The complete role includes decisions before and after a handoff.'),
('NFL',14,'nfl-15-v1','Which defensive philosophy is most fun to watch?','["Aggressive pressure","Disguised coverage","Strong front four","Flexible personnel"]'::jsonb,'Different philosophies make offenses solve different problems.'),
('NFL',15,'nfl-16-v1','What matters most when assessing a trade?','["Roster need","Future draft capital","Contract flexibility","Player development fit"]'::jsonb,'Roster decisions must consider immediate and long-term value.'),
('NFL',16,'nfl-17-v1','Which part of football film analysis is most interesting?','["Route concepts","Blocking assignments","Coverage rotations","Quarterback reads"]'::jsonb,'The film offers context that a highlight clip can miss.'),
('NFL',17,'nfl-18-v1','What would you focus on in a rebuilding offseason?','["Draft capital","Develop the line","Find foundational veterans","Improve coaching structure"]'::jsonb,'A rebuild must set priorities instead of treating every position as urgent.'),
('NFL',18,'nfl-19-v1','Which type of game is most entertaining?','["Defensive chess match","Balanced back-and-forth","Explosive offense","Methodical possession battle"]'::jsonb,'Entertainment does not require one single style of football.'),
('NFL',19,'nfl-20-v1','What should broadcasts explain more clearly?','["Coverage schemes","Clock decisions","Personnel packages","Rule explanations"]'::jsonb,'A good explanation helps fans notice the next layer of play.'),
('NFL',20,'nfl-21-v1','Which positional skill is easiest to overlook?','["Tackle footwork","Receiver spacing","Safety angles","Special-teams timing"]'::jsonb,'Details that matter often happen away from the ball.'),
('NFL',21,'nfl-22-v1','What makes a rookie season encouraging?','["Improving technique","Consistency","Role growth","Smart decisions"]'::jsonb,'Development can be visible even before big statistical totals.'),
('NFL',22,'nfl-23-v1','If you could interview a retired player, what topic first?','["Preparation routines","Team chemistry","Tactical changes","Career lessons"]'::jsonb,'A player''s perspective can reveal what fans rarely see.'),
('NFL',23,'nfl-24-v1','What is the ideal way to experience the draft?','["Watch every pick","Study the board beforehand","Analyze team fits","Review the classes afterward"]'::jsonb,'Draft weekend offers several ways to engage.'),
('NFL',24,'nfl-25-v1','Which aspect of football history interests you most?','["Changing offensive styles","Historic defenses","Franchise traditions","Iconic coaching ideas"]'::jsonb,'Football keeps evolving while preserving a rich memory.'),
('NFL',25,'nfl-26-v1','What should a GM do with a difficult roster decision?','["Trust the film","Value long-term flexibility","Listen to coaching needs","Balance every piece"]'::jsonb,'Competing priorities make front-office decisions complicated.'),
('NFL',26,'nfl-27-v1','Which type of team leader do you admire?','["Quiet example-setter","Vocal organizer","Mentor to young players","Steady problem solver"]'::jsonb,'Leadership can be expressed in very different ways.'),
('NFL',27,'nfl-28-v1','What makes a strong game recap?','["Tactical turning points","Key individual performances","Clear context","The emotional story"]'::jsonb,'A recap can convey the game without pretending one number explains everything.'),
('NFL',28,'nfl-29-v1','Which football debate feels most meaningful?','["Era comparisons","Building a franchise","Offense versus defense","Coaching philosophy"]'::jsonb,'Constructive disagreement is part of enjoying the sport.'),
('NFL',29,'nfl-30-v1','What would you design into a fictional football team?','["A distinct defense","A flexible offense","A development pipeline","A unique fan culture"]'::jsonb,'A team identity combines sport, strategy and connection.'),
('MOVIES',0,'movies-01-v1','What makes you remember a movie long after it ends?','["Characters","Visual style","Story structure","Emotional impact"]'::jsonb,'Different viewers carry home different parts of the same film.'),
('MOVIES',1,'movies-02-v1','Which genre would you choose for movie night?','["Comedy","Adventure","Mystery","Drama"]'::jsonb,'Movie night is about the mood as much as the title.'),
('MOVIES',2,'movies-03-v1','What is your favorite kind of opening scene?','["Immediate action","Quiet mystery","Character introduction","Unexpected visual"]'::jsonb,'A strong opening establishes the promise of a film.'),
('MOVIES',3,'movies-04-v1','Which role matters most in a great ensemble?','["Lead character","Supporting cast","Antagonist","Comic relief"]'::jsonb,'An ensemble works when each character serves the story.'),
('MOVIES',4,'movies-05-v1','What makes a satisfying ending?','["Emotional resolution","A thoughtful open question","A surprise that fits","A quiet reflection"]'::jsonb,'An ending can deliver closure or invite a conversation.'),
('MOVIES',5,'movies-06-v1','Which film craft fascinates you most?','["Cinematography","Editing","Set design","Sound design"]'::jsonb,'Movies are built from many crafts working together.'),
('MOVIES',6,'movies-07-v1','When reading a movie review, what do you want first?','["Spoiler-free verdict","Performance analysis","Story themes","Craft and technique"]'::jsonb,'A review can recommend a film or help you understand it.'),
('MOVIES',7,'movies-08-v1','What makes a fictional world believable?','["Consistent rules","Lived-in details","Convincing characters","Distinct visual identity"]'::jsonb,'World-building should support a story rather than distract from it.'),
('MOVIES',8,'movies-09-v1','Which kind of protagonist draws you in?','["Reluctant hero","Conflicted outsider","Determined underdog","Unexpected leader"]'::jsonb,'The appeal of a lead often comes from the choices ahead of them.'),
('MOVIES',9,'movies-10-v1','What is the best setting for a movie marathon?','["Classic favorites","Director retrospective","Genre theme","New discoveries"]'::jsonb,'A marathon is its own way of curating a film experience.'),
('MOVIES',10,'movies-11-v1','Which quality makes a comedy memorable?','["Timing","Character chemistry","Clever situations","Heart"]'::jsonb,'Humor can work through performance, structure and connection.'),
('MOVIES',11,'movies-12-v1','Which aspect of a mystery is most satisfying?','["Intriguing premise","Fair clues","Complex characters","Thoughtful resolution"]'::jsonb,'A good mystery rewards attention and curiosity.'),
('MOVIES',12,'movies-13-v1','What makes an action sequence compelling?','["Clear geography","Inventive choreography","Character stakes","Rhythm and editing"]'::jsonb,'Action can be more expressive when the viewer understands the choices.'),
('MOVIES',13,'movies-14-v1','Which kind of supporting performance stands out?','["Scene-stealing","Quietly nuanced","Great chemistry","Character transformation"]'::jsonb,'A supporting actor can shape the tone of an entire story.'),
('MOVIES',14,'movies-15-v1','Which visual style appeals to you most?','["Naturalistic","Bold and colorful","Minimalist","Stylized fantasy"]'::jsonb,'Art direction shapes the feeling of a movie.'),
('MOVIES',15,'movies-16-v1','What is your ideal cinema-going experience?','["A packed audience","A quiet matinee","A themed event","A small theater screening"]'::jsonb,'The audience and venue change the way a film feels.'),
('MOVIES',16,'movies-17-v1','Which adaptation challenge is biggest?','["Preserving themes","Condensing the story","Casting characters","Finding a cinematic language"]'::jsonb,'A film version has to find its own rhythm while honoring what inspired it.'),
('MOVIES',17,'movies-18-v1','What makes a sequel worth watching?','["New story ideas","Character growth","Fresh visual identity","A satisfying continuation"]'::jsonb,'A sequel can honor an original while offering something new.'),
('MOVIES',18,'movies-19-v1','Which element of a great villain matters most?','["Motivation","Presence","Complexity","Connection to the hero"]'::jsonb,'An antagonist can sharpen the story''s central conflict.'),
('MOVIES',19,'movies-20-v1','What would you prioritize if you were directing a scene?','["Blocking","Performance","Lighting","Pacing"]'::jsonb,'A director turns many small choices into one experience.'),
('MOVIES',20,'movies-21-v1','Which kind of movie debate is most fun?','["Favorite performances","Genre comparisons","Alternate endings","Directorial styles"]'::jsonb,'Film appreciation is richer when people explain why.'),
('MOVIES',21,'movies-22-v1','How do you prefer a story to unfold?','["Linear timeline","Multiple perspectives","Slow reveal","Nonlinear structure"]'::jsonb,'Story structure changes how viewers experience information.'),
('MOVIES',22,'movies-23-v1','What makes a coming-of-age film resonate?','["Relatable change","Authentic friendships","Humor","Emotional honesty"]'::jsonb,'Stories about growth connect through specific human experiences.'),
('MOVIES',23,'movies-24-v1','Which filmmaker question would you ask?','["How was the idea developed?","How did the cast prepare?","How were key scenes designed?","What changed in editing?"]'::jsonb,'Behind-the-scenes discussions can illuminate the creative process.'),
('MOVIES',24,'movies-25-v1','What would make a movie recommendation useful?','["Mood match","Similar themes","Runtime and pacing","Spoiler-free context"]'::jsonb,'A useful recommendation understands what the viewer wants from the evening.'),
('MOVIES',25,'movies-26-v1','Which part of a film makes you revisit it?','["The performances","Hidden details","Atmosphere","The themes"]'::jsonb,'Rewatching allows a viewer to notice something new.'),
('MOVIES',26,'movies-27-v1','What is your favorite kind of film festival program?','["Independent features","International cinema","Short films","Genre showcases"]'::jsonb,'Festivals expand the types of stories we encounter.'),
('MOVIES',27,'movies-28-v1','What makes a film poster effective?','["A strong central image","Typography","Mood and color","A sense of mystery"]'::jsonb,'A poster sets expectations before the movie begins.'),
('MOVIES',28,'movies-29-v1','Which animated-film quality do you appreciate most?','["Visual imagination","Character expressiveness","Storytelling","World design"]'::jsonb,'Animation offers a broad creative language.'),
('MOVIES',29,'movies-30-v1','What would you want in a movie-club discussion?','["Theme exploration","Craft breakdown","Personal reactions","Different interpretations"]'::jsonb,'The conversation after a movie can be part of the experience.');
create table scope_fan_private.daily_poll_votes(
 user_id uuid not null references auth.users(id) on delete cascade,day date not null,
 category text not null check(category in('NBA','NFL','MOVIES')),poll_id text not null,
 choice int not null check(choice between 0 and 3),created timestamptz not null default clock_timestamp(),
 primary key(user_id,day,category),foreign key(category,poll_id) references scope_fan_private.daily_poll_catalog(category,poll_id)
);
create index daily_poll_totals on scope_fan_private.daily_poll_votes(category,day,poll_id,choice);
alter table scope_fan_private.daily_poll_catalog enable row level security;
alter table scope_fan_private.daily_poll_votes enable row level security;
revoke all on scope_fan_private.daily_poll_catalog,scope_fan_private.daily_poll_votes from public,anon,authenticated,service_role;
create function scope_fan_private.daily_poll_question(d date,c text) returns scope_fan_private.daily_poll_catalog language sql stable set search_path='' as $$
 select q from scope_fan_private.daily_poll_catalog q where q.category=c and q.ordinal=mod(mod(d-date '2020-01-01'+case c when 'NBA' then 0 when 'NFL' then 11 when 'MOVIES' then 19 else -100 end,30)+30,30)
$$;
create function scope_fan_private.daily_poll_results(d date,c text) returns jsonb language plpgsql stable set search_path='' as $$
declare q scope_fan_private.daily_poll_catalog%rowtype; counts jsonb; pct jsonb; n bigint;
begin
 q:=scope_fan_private.daily_poll_question(d,c);
 if q.poll_id is null then raise exception 'Poll unavailable';end if;
 with tally as (select i,count(v.user_id) as votes from generate_series(0,3)i left join scope_fan_private.daily_poll_votes v on v.category=c and v.day=d and v.poll_id=q.poll_id and v.choice=i group by i),
 totals as (select coalesce(sum(votes),0)::bigint as total from tally)
 select jsonb_agg(votes order by i),jsonb_agg(case when total=0 then 0.0 else round(100.0*votes/total,1) end order by i),max(total) into counts,pct,n from tally cross join totals;
 return jsonb_build_object('date',to_char(d,'YYYY-MM-DD'),'category',c,'poll_id',q.poll_id,'question',q.question,'choices',q.choices,'context',q.context,'total',n,'counts',counts,'percentages',pct,'asOf',statement_timestamp());
end$$;
create function scope_fan_private.daily_poll_read(p jsonb) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date:=(statement_timestamp() at time zone 'America/New_York')::date;d date;c text:=p->>'category';
begin
 if jsonb_typeof(p) is distinct from 'object' or (p-'date'-'category')<>'{}'::jsonb or c is null or c not in('NBA','NFL','MOVIES') or p->>'date' is null or p->>'date' !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' then raise exception 'Invalid poll date or category';end if;
 d:=(p->>'date')::date;if d>today or d<today-14 then raise exception 'Date outside poll archive';end if;
 return scope_fan_private.daily_poll_results(d,c);
end$$;
create function scope_fan_private.daily_poll_account(op text,p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=scope_fan_private.member();today date:=(clock_timestamp() at time zone 'America/New_York')::date;d date;c text:=p->>'category';q scope_fan_private.daily_poll_catalog%rowtype; chosen int; inserted boolean; stamp timestamptz;
begin
 if jsonb_typeof(p) is distinct from 'object' or octet_length(p::text)>1024 or c is null or c not in('NBA','NFL','MOVIES') or p->>'date' is null or p->>'date' !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' then raise exception 'Invalid poll payload';end if;
 d:=(p->>'date')::date;if d>today or d<today-14 then raise exception 'Date outside poll archive';end if;
 q:=scope_fan_private.daily_poll_question(d,c);if q.poll_id is null then raise exception 'Poll unavailable';end if;
 if op='mine' then
  if (p-'date'-'category')<>'{}'::jsonb then raise exception 'Invalid payload';end if;
  select choice into chosen from scope_fan_private.daily_poll_votes where user_id=u and day=d and category=c and poll_id=q.poll_id;
  return jsonb_build_object('date',to_char(d,'YYYY-MM-DD'),'category',c,'poll_id',q.poll_id,'choice',chosen);
 elsif op='vote' then
  if (p-'date'-'category'-'poll_id'-'choice')<>'{}'::jsonb or d<>today or p->>'poll_id' is distinct from q.poll_id or jsonb_typeof(p->'choice') is distinct from 'number' or p->>'choice' !~ '^[0-3]$' then raise exception 'Refresh today’s poll';end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text||':'||c,9157));
  stamp:=clock_timestamp();
  if d<>(stamp at time zone 'America/New_York')::date or not exists(select 1 from public.scope_account_access a where a.user_id=u and a.enabled) then raise exception 'Poll closed or account unavailable';end if;
  insert into scope_fan_private.daily_poll_votes(user_id,day,category,poll_id,choice,created) values(u,d,c,q.poll_id,(p->>'choice')::int,stamp) on conflict do nothing;
  inserted:=found;
  select choice into chosen from scope_fan_private.daily_poll_votes where user_id=u and day=d and category=c and poll_id=q.poll_id;
  return jsonb_build_object('saved',inserted,'date',to_char(d,'YYYY-MM-DD'),'category',c,'poll_id',q.poll_id,'choice',chosen,'results',scope_fan_private.daily_poll_results(d,c));
 else raise exception 'Unsupported poll operation';end if;
end$$;
revoke all on function scope_fan_private.daily_poll_question(date,text),scope_fan_private.daily_poll_results(date,text),scope_fan_private.daily_poll_read(jsonb),scope_fan_private.daily_poll_account(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function scope_fan_private.daily_poll_read(jsonb) to anon,authenticated;
grant execute on function scope_fan_private.daily_poll_account(text,jsonb) to authenticated;
create function public.scope_daily_fan_poll_read_v1(p jsonb) returns jsonb language sql security invoker set search_path='' as $$select scope_fan_private.daily_poll_read(p)$$;
create function public.scope_daily_fan_poll_account_v1(op text,p jsonb) returns jsonb language sql security invoker set search_path='' as $$select scope_fan_private.daily_poll_account(op,p)$$;
revoke all on function public.scope_daily_fan_poll_read_v1(jsonb),public.scope_daily_fan_poll_account_v1(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.scope_daily_fan_poll_read_v1(jsonb) to anon,authenticated;
grant execute on function public.scope_daily_fan_poll_account_v1(text,jsonb) to authenticated;
commit;
