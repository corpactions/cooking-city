#!/bin/sh
# Renders Rosy in every fur colour, and each thing she can wear as its own layer.
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
NAMES=""
for n in pet-gold pet-cocoa pet-snow pet-berry pet-lilac \
  wear-hat.party wear-hat.chef wear-hat.crown wear-hat.wizard wear-hat.flowers wear-hat.sunhat \
  wear-glasses.round wear-glasses.hearts wear-glasses.stars wear-bow.pink wear-bow.daisy \
  wear-back.cape wear-back.wings wear-paws.socks wear-paws.boots; do
  NAMES="$NAMES $n $n@happy $n@perk $n@cover $n@nap"
done
"$B" -b -P art/blender/render.py -- "$(pwd -W)/art/out" $NAMES 2>&1 | grep -E "^DONE|Traceback|Error:|line [0-9]+" | grep -v HIP
echo ALL RENDERED
