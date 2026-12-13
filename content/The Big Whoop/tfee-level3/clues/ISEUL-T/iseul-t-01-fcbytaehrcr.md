---
title: "fcbytaehrcr"
type: clue
artwork: "[[THE_FINALS_ISEUL-T_wallpaper.png]]"
number: 1
status: unsolved
image: Steps_fcbytaehrcr.png
tags:
  - clue
  - level-3
---
![[Steps_fcbytaehrcr.png]]

## Description
The bottom right of the artwork has faint lines. By adjusting the levels of the image, rows with eight columns of solid and empty cells are revealed. You can convert them to binary. From there you can convert them to text.

At the moment, we don't know what these characters are supposed to lead to.

## [Steps](https://gchq.github.io/CyberChef/#recipe=From_Binary('Space',8)&input=MDExMDAxMTAgMDExMDAwMTEgMDExMDAwMTAgMDExMTEwMDEgMDExMTAxMDAgMDExMDAwMDEgMDExMDAxMDEgMDExMDEwMDAgMDExMTAwMTAgMDExMDAwMTEgMDExMTAwMTA&ieol=CRLF&oeol=CRLF)

1. Starting with the top row, convert every two rows to binary:
   ```
   01100110
   01100011
   01100010
   01111001
   01110100
   01100001
   01100101
   01101000
   01110010
   01100011
   01110010
   ```
   
2. Convert the Binary to ASCII:
   ```
   fcbytaehrcr
   ```
