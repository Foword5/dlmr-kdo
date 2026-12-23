-- Les images « sourire », « emoji » et « robot » ont été retirées (seuls les animaux restent) :
-- les personnes qui en avaient choisi une repassent sur leur initiale.
update public.person
set avatar = null
where avatar is not null
  and avatar !~ '^animal-';
