"""Puts Deskpet's few lines back into index.html after it has been replaced. Changes nothing if they are there already."""
import re, sys
from pathlib import Path
page = Path(__file__).resolve().parent.parent / 'index.html'; t = old = page.read_text(encoding='utf-8', newline='')
late = lambda *names: ','.join(f'get {k}(){{return {v}}}' for k, v in (n.split(':') if ':' in n else (n, n) for n in names))  # these are made further down the page than this spot
HOOK = 'window.grove={store:useStore,timer:useTimer,React:reactExports,set Sidebar(f){Sidebar=f},set MobileNav(f){MobileNav=f},get stageFor(){return stageFor},set stageFor(f){stageFor=f},get workEvents(){return workEvents},set workEvents(f){workEvents=f},' + late('PAGES', 'ROUTES', 'ui:useUI', 'toast', 'cal:useCalendarSync', 'cloud:useCloud', 'COLORS:COURSE_COLORS', 'HOME_CARDS', 'SHOP', 'CRITTERS', 'UPGRADES', 'upgradeCost') + ',state:groveState,go:navigate,route:useRoute,data:useAppData,now:useNow,nextUp,plan:buildTodayPlan,busy:useTodayBusy,events:buildEvents,key:todayKey,days:daysUntil,tick:toggleTaskWithToast,startTopic:startTopicSession,startDeadline:startDeadlineSession,startBlock:startPlanBlock,patch:patchPart,uid:uid$1,badges:useBadges,priorities:buildPriorities,finish:completePriority,homeRows,QuestList,BossPanel,Section,Segmented,Deco,Critter};window.look&&window.look.start(window.grove);'
SPOT = 'useTimer.subscribe(i=>{try{'
HEAD = ''.join(f'<link rel="stylesheet" href="/look/{c}.css">' for c in ('fonts', 'look')) + ''.join(f'<script src="/look/{s}.js" defer></script>' for s in ('themes', 'scene', 'trees1', 'trees2', 'trees3', 'trees4', 'forest', 'motion', 'places', 'spent', 'dates', 'look'))  # has to come before the page's own script
SCRIPTS = ['<script src="/deskpet-link.js" defer></script>']
if 'window.grove={' in t: t = re.sub(r'window\.grove=\{[^;]*\};(window\.look&&window\.look\.start\(window\.grove\);)?', lambda _: HOOK, t, count=1)
elif t.count(SPOT) == 1: t = t.replace(SPOT, HOOK + SPOT)
else: print('::warning::This version of the page is built differently, so the phone can only read it, not tick things off.')
if HEAD not in t:
    t = re.sub(r'<link rel="stylesheet" href="/look/[^>]*>|<script src="/look/[^>]*></script>', '', t)
    if t.count('<script type="module"') == 1: t = t.replace('<script type="module"', HEAD + '<script type="module"')
    else: print('::warning::No place for the new look, so the page shows its classic one.')
for s in SCRIPTS:
    if s in t: continue
    if t.count('</body>') != 1: sys.exit('No single </body> to put the scripts before.')
    t = t.replace('</body>', f'{s}\n  </body>')
LABEL = '" of ",MAX_LEVEL,'  # the old tree page says "level 5 of 30"; with the look there are 60
if t.count(LABEL) == 1: t = t.replace(LABEL, '" of ",window.look?60:MAX_LEVEL,')
ROW = [('className:"flex shrink-0 items-center",children:[Ct&&jsxRuntimeExports.jsx(IconButton,{label:`Start a focus session for ${i.title}`', 'className:"flex shrink-0 items-center",children:[window.look&&window.look.startTask?window.look.startTask(i):Ct&&jsxRuntimeExports.jsx(IconButton,{label:`Start a focus session for ${i.title}`'),
       ('icon:jsxRuntimeExports.jsx(Clock,{}),children:formatMinutes(i.estimatedMinutes)}),jsxRuntimeExports.jsx(Meta,{icon:jsxRuntimeExports.jsx(Flag,{className:FLAG[i.priority]})', 'icon:jsxRuntimeExports.jsx(Clock,{}),children:window.look&&window.look.taskTime?window.look.taskTime(i):formatMinutes(i.estimatedMinutes)}),jsxRuntimeExports.jsx(Meta,{icon:jsxRuntimeExports.jsx(Flag,{className:FLAG[i.priority]})')]  # a row on the Tasks page: Start, and time spent
ROW.append(('items:[{label:"Edit",icon:jsxRuntimeExports.jsx(Pencil,{}),onSelect:()=>_({kind:"task",id:i.id})},{label:c?"Hide subtasks":"Subtasks"',
            'items:[{label:"Edit",icon:jsxRuntimeExports.jsx(Pencil,{}),onSelect:()=>_({kind:"task",id:i.id})},...(window.look&&window.look.addTime?[{label:"Add time",icon:jsxRuntimeExports.jsx(Clock,{}),onSelect:()=>window.look.addTime(i.id)}]:[]),{label:c?"Hide subtasks":"Subtasks"'))      # and Add time in its menu
for a, b in ROW:
    if t.count(a) == 1: t = t.replace(a, b)
    elif b not in t: print('::warning::The rows on the Tasks page are built differently, so they have no Start button or time spent.')
# date boxes that always read dd/mm/yyyy, and the two spots that wrote a backup's date the browser's way
t = re.sub(r'jsxRuntimeExports\.jsx\("input",(\{(?:id:"[^"]*",)?type:"date")', r'jsxRuntimeExports.jsx(window.look&&window.look.DateBox||"input",\1', t)
if 'window.look.DateBox' not in t: print('::warning::The date boxes are built differently, so they follow the browser again.')
t = t.replace('new Date(a.at).toLocaleString([],{day', 'new Date(a.at).toLocaleString("en-GB",{day').replace('new Date(a.at).toLocaleString()', 'new Date(a.at).toLocaleString("en-GB")')
if t != old: page.write_text(t, encoding='utf-8', newline=''); print('Added.')
else: print('Already there.')
