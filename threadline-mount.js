/* Attach to the final renderer after Studio hooks. */
'use strict';
(function(){const previous=render;render=function(preserve=false){previous(preserve);Threadline.afterRender();};athleteArt=function(){return '<img src="./jersey-mark.svg" alt="Original Roster jersey illustration" width="400" height="400">';};render(true);})();
