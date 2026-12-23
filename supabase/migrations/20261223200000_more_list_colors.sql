-- Plus de couleurs de liste : violet, jaune, vert pomme, marron, ardoise.
alter table public.person drop constraint person_color_value;
alter table public.person add constraint person_color_value
  check (color in ('prune', 'grape', 'violet', 'pink', 'red', 'orange', 'yellow', 'lime',
                   'green', 'teal', 'cyan', 'blue', 'indigo', 'brown', 'slate'));
