-- Update light theme
UPDATE "themes" 
SET "colors" = '{"background":"#FFFFFF","foreground":"#0A0D14","primary":"#101828","secondary":"#F1F5F9","accent":"#E6EEF5","card":"#FFFFFF","muted":"#F7F8FA"}'
WHERE "name" = 'light';

-- Update dark theme
UPDATE "themes" 
SET "colors" = '{"background":"#030711","foreground":"#E1E6EF","primary":"#F8FAFC","secondary":"#101828","accent":"#1E293B","card":"#070D1A","muted":"#131D31"}'
WHERE "name" = 'dark';

-- Update ocean theme
UPDATE "themes" 
SET "colors" = '{"background":"#F5FAFD","foreground":"#102A3C","primary":"#0083C5","secondary":"#07ADD8","accent":"#E1F5FA","card":"#F9FDFF","muted":"#EAF5FB"}'
WHERE "name" = 'ocean';

-- Update forest theme
UPDATE "themes" 
SET "colors" = '{"background":"#F5FBF5","foreground":"#0D2912","primary":"#1A8039","secondary":"#4CAA32","accent":"#E3F7E6","card":"#F9FDF9","muted":"#EEF6EE"}'
WHERE "name" = 'forest';

-- Update sunset theme
UPDATE "themes" 
SET "colors" = '{"background":"#FBF7F5","foreground":"#2A1304","primary":"#C73B1E","secondary":"#F1A00A","accent":"#FDEEE3","card":"#FDFAF9","muted":"#F6EFE9"}'
WHERE "name" = 'sunset';

-- Update midnight theme
UPDATE "themes" 
SET "colors" = '{"background":"#13101B","foreground":"#E6DFF0","primary":"#9E7DE1","secondary":"#BF40BF","accent":"#2E1F47","card":"#1D172B","muted":"#28213A"}'
WHERE "name" = 'midnight';

-- Update purple theme
UPDATE "themes" 
SET "colors" = '{"background":"#F9F5FB","foreground":"#2A1138","primary":"#B21CAD","secondary":"#D458CC","accent":"#F3E5F9","card":"#FCF9FD","muted":"#F4EDF6"}'
WHERE "name" = 'purple';

-- Update mint theme
UPDATE "themes" 
SET "colors" = '{"background":"#F5FBF9","foreground":"#0F2A23","primary":"#17AD74","secondary":"#25BAB9","accent":"#E3F7F1","card":"#F9FDFC","muted":"#EEF6F3"}'
WHERE "name" = 'mint';

-- Update coffee theme
UPDATE "themes" 
SET "colors" = '{"background":"#F9F7F5","foreground":"#241A11","primary":"#8D4925","secondary":"#B37B3F","accent":"#F5EFE7","card":"#FCFBF9","muted":"#F5F3F0"}'
WHERE "name" = 'coffee';

-- Update coral theme
UPDATE "themes" 
SET "colors" = '{"background":"#F9F5F5","foreground":"#2A1311","primary":"#E6404F","secondary":"#F47B37","accent":"#FBEDE9","card":"#FCF9F8","muted":"#F5EFEE"}'
WHERE "name" = 'coral';

-- Update original theme
UPDATE "themes" 
SET "colors" = '{"background":"#FFFFFF","foreground":"#0A0D14","primary":"#4B9395","secondary":"#E3EEEF","accent":"#F1F7F7","card":"#FFFFFF","muted":"#F5F7F9"}'
WHERE "name" = 'original';