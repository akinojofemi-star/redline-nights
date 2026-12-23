I=(r'^int_|^int |interior|leather|skin|velvet|alcant|speaker|carpet|belt|seat|steer|dash|gauge|cockpit|pedal|headliner|cloth|tiling|mottled|stitch|needle','delete')
R={
'delta':([(r'^11mtl','paint'),(r'0021mtl','delete'),(r'meshpart1|^tire1','wheel'),(r'meshessdg1','glass'),(r'devo0(15|07|72|73|19|25|11|05|22|24|26|13|58|50)1|evo0(23|16)1','delete')],{}),
'ek9':([(r'tire','wheel'),(r'silver','wheel'),(r'glass_02','light')],{}),
'mx5na':([(r'^clearglass','light'),(r'orangeglass','light'),I],{}),
'abarth':([(r'^material$','delete'),(r'auto_22','paint'),(r'auto_6|auto_1$','glass'),(r'auto_11|translucent|material_34x','light'),(r'^auto$','light_tail'),(r'auto_(5|13|17|19|15|9|8)$','delete'),(r'material_30|color_b06','wheel'),(r'0131_silver$','chrome')],{}),
'celica':([(r'^body_2|matte_col','trim'),(r'detail_glass_clear|amber|lights_glass|reflector','light'),(r'detail_glass_red','light_tail'),(r'^headliner|cloth|leather|stitch|bump','delete'),I],{}),
'r34':([(r'car_paint','paint'),(r'^material\.004|^air_duct|^tire','wheel'),(r'glass_sefid|nooor|^ligh$','light'),(r'back_lght|material\.003|led','light_tail'),(r'^body_color','black'),(r'^exus|material\.002','chrome'),(r'carbon','trim')],{}),
'supra4':([(r'^esta80$','paint'),(r'esta80_(coupe$|boot|nobumper|backface|interior|mats|seats)|sdd_|rrpbr','delete'),(r'scene_-_root|chargespeed_wheel|^\.002','wheel'),(r'glass_clear|headlight','light'),(r'taillight|blinker_l','light_tail'),(r'esta80_glass','glass'),(r'bailey','trim')],{}),
'm3e46':([(r'calipers','trim'),(r'^alu_ext','wheel'),(r'tire-low|brake_hub','wheel'),(r'glass_ext-red|glass_-_red','light_tail'),(r'glass_-_clear','light'),(r'window_border','trim'),(r'momo|leather|internals','delete')],{}),
'm3e30':([(r'rubber','trimrub'),(r'disc|caliper','trim'),(r'emission|dashb|heater|asphalt|plastic$x','delete'),(r'window_trim','trim'),(r'interior','delete')],{}),
'nissanz':([(r'coloured','trim'),(r'painttnr','paint'),(r'windowinside|enginea','delete'),(r'black_glass','glass'),(r'orange_glass','light'),(r'red_glass','light_tail'),(r'calliper|brakedisc','trim'),I],{}),
'evo6':([(r'^int_|cockpit|mirror','delete'),(r'glass_surr','trim'),(r'orange','light'),(r'^window','glass'),(r'^material$','wheel')],{}),
'm3g80':([(r'merged_mat','paint'),(r'wheelcolor|carbon11mtl_24|^lugs','wheel'),(r'^window1|doorwindow','glass'),(r'headlightglass','light'),(r'taillight','light_tail'),(r'hoodclear','delete'),(r'gloss1mtl(_1|_0|_2)?$|interior|engine|straight|carbon11mtl_(12|15|16|17|19|23)','delete'),(r'gloss1mtl_[56]|carbon|splitter|union','trim')],{}),
'giulia':([(r'^int_','delete'),(r'rim|tyre','wheel'),(r'damage_glass','glass'),(r'rear','light_tail'),(r'light','light')],{}),
'rcf':([(r'mirrorbasela0021|bodyantenna','paint'),(r'wheellf|^tyrerr','wheel'),(r'glassrfinta','glass'),(r'^glassfinta|sidemark','light'),(r'doorcard|speakerd|seatbelt|steer|lcd|center|enginebay|arrow','delete'),(r'taillight','light_tail')],{}),
'exige':([(r'chassis','paint'),(r'car_rim|battistrada','wheel'),(r'int_vetro|int_glass','glass'),(r'^int_|engine','delete'),(r'lights_back','light_tail'),(r'lights_0','glass'),(r'lights','light'),(r'car_bottom','trim')],{}),
'lfa':([(r'coloured','trim'),(r'paint_mat','paint'),(r'orange','light'),(r'red_glass','light_tail'),(r'calliper','trim'),I],{}),
'f458':([(r'^rim_|inner_rim|outer_rim','wheel'),(r'^rubber','trim'),(r'bump_|digital|headliner|mottled|stitch|leather|cloth|wphong','delete'),(r'lights_glass|detail_glass_clear','light'),(r'emblem','chrome')],{}),
'sls':([(r'^int_','delete'),(r'blurred','delete'),(r'lights_rear','light_tail'),(r'damage_glass','delete'),(r'glass_clear','light'),(r'carpaint','paint')],{}),
'f40':([(r'^material$','paint'),(r'rrims|scene_-_root','wheel'),(r'cockpit|skin|display|pedal|tappet|gauge|sheft|strelki|mechanics\.001','delete'),(r'glass|window$','glass'),(r'brakelight|vehiclelight|reverse','light_tail'),(r'signal|headlight|window\.001','light'),(r'mechanics|chrome$|grid','trim')],{}),
'viper':([(r'^body1$','trim'),(r'^body$|m02_2','paint'),(r'advan|^color_002|^color_1$','wheel'),(r'window','glass'),(r'color_b01$|a07_1|^material_9|^black1$','delete'),(r'c07','trim'),(r'glass_gray|f_light','light'),(r'tail_light|tinted_1|material_21','light_tail'),(r'^color_','trim')],{}),
'cgt':([(r'c1_paint','paint'),(r'interior|c1_engine|bealt|foor|warning|mat_in|gilla_int','delete'),(r'wheel1a','wheel'),(r'vidrios','glass'),(r'rojo','light_tail'),(r'c1_light','light'),(r'negro|base','trim'),(r'calliper','trim')],{}),
'zonda':([(r'^body\.','paint'),(r'inner_rim|outer_rim|^rim|tyre|^hub','wheel'),(r'^window|int_glass|black_glass','glass'),(r'leather|mottled|^plastic\.|unicolor|solid|metal\.','delete'),(r'taillight','light_tail'),(r'^glass|detail_glass|oldhead|indicator','light'),(r'body_2|matte|misc','trim')],{}),
'apollo':([(r'^apolloie$','paint'),(r'scene_-_root|csr2','wheel'),(r'alcant|interior|int(horn|light|neut|park|rev|sig)|display|badging','delete'),(r'glass$|glass_2\.001','glass'),(r'lights2|glass_2$|vehiclel|chmsl','light_tail'),(r'headlight|runningl','light'),(r'amdb11','trim')],{}),
}
R['m3e30'][0][0]=(r'rubber','wheel')

def ch(i,add=(),**k): R[i]=(list(add)+R[i][0],{**R[i][1],**k})
ch('delta',[(r'evo0751','light'),(r'devo0641','light_tail')],nose='+y')
ch('ek9',[(r'silver','trim')],nose='+y',grab_rims=True)
ch('m3e46',[(r'^alu_ext','trim')],ref=('tire-low',1.03),grab_rims=True)
ch('m3e30',[(r'asphalt','delete')],ref=('wheel_rim',1.42),scale=1.82)
ch('supra4',nose='+y',ref=('chargespeed_wheel',1.4))
ch('m3g80',[(r'taillightglass21','glass')])
ch('celica',[(r'^body_2','paint')])
ch('giulia',[(r'ext_chrome','black')],ref=('ext_tyre',1.02))
ch('f458',[(r'emblem','trim'),(r'^rubber','wheel')],ref=('outer_rim',1.35))
ch('viper',grab_rims=True)
ch('f40',[(r'griddx','delete')],weld=0)
R['ek9'][1]['nose']='-y'; R['supra4'][1]['nose']='-y'
R['m3e46'][1].pop('grab_rims'); R['m3e46'][0].pop(0)
R['f40'][1]['preweld']=1
R['f40'][1]['spike']=.45
ch('m3g80',[(r'taillightglass21mtl_0','light_tail')])
R['m3g80'][0][0]=(r'taillightglass21mtl_0','glass'); R['m3g80'][0].insert(0,(r'taillightglass21mtl$','light_tail')); R['m3g80'][1]['nose']=NOSE_M3 if 'NOSE_M3' in globals() else '+y'
