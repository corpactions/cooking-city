#!/bin/sh
# Renders the pictures added for days 2 to 6.
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
NAMES=$(cd art/blender && python -c "
import re
s=open('more.py').read()
names=re.findall(r\"^    '(\w+)': \(\", s, re.M)
pairs=['', '_cream','_berry','_blue','_choc','_cream_berry','_cream_blue','_cream_choc','_berry_blue','_berry_choc','_blue_choc']
names+=['p_'+b+p for b in ('pancake','waffle') for p in pairs]
print(' '.join(names))
")
"$B" -b -P art/blender/render.py -- "$(pwd -W)/art/out" $NAMES strawberries | grep -E "^DONE|Error|Traceback|line [0-9]+" 
"$B" -b -P art/blender/scene.py -- "$(pwd -W)/art/out" wall:rainbow wall:beach counter:rainbow counter:beach | grep -E "^DONE|Error|Traceback|line [0-9]+"
echo ALL RENDERED
