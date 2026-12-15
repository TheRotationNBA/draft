-- Owner report. Run privately in the SQL editor. Counts include test activity.
-- Repeat browsers can count once per Eastern calendar day.
with days as (
 select (now() at time zone 'America/New_York')::date - n as day
 from generate_series(0,13) as n
)
select day, coalesce(browsers,0) as counted_browsers,
 coalesce(drafts,0) as completed_drafts, coalesce(trades,0) as applied_trades,
 round(drafts::numeric/nullif(browsers,0),2) as drafts_per_browser,
 round(trades::numeric/nullif(browsers,0),2) as trades_per_browser
from days left join rotation_private.metrics using(day)
order by day desc;
