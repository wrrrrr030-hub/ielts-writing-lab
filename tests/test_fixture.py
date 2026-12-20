from pathlib import Path
import json,zipfile,io
from PIL import Image,ImageDraw
from jsonschema import validate
root=Path(__file__).resolve().parent.parent
def ass():
 return {'criteria':{k:{'band':None,'evidence':[],'strengths':[],'next_gap':[],'priority':[]} for k in ['TA','CC','LR','GRA']},'overall':None,'word_count':0,'limitations':['仅软件测试，不是正式评分']}
orig='The share of sports decreased a lot from 19% to 6%.'
v65='The share of sports fell sharply from 19% to 6%.'
v7='The share of sports fell by 13 percentage points, from 19% to 6%.'
def p(t):return [{'id':'p0','role':'body1','text':t}]
def v(t,b,q,id):
 return {'id':id,'target_band':b,'text':t,'paragraphs':p(t),'assessment':ass(),'changes':[{'id':'c'+id,'source':[{'paragraph_id':'p0','quote':'decreased a lot','occurrence':1}],'destination':[{'paragraph_id':'p0','quote':q,'occurrence':1}],'operation':'replace','severity':'recommended','is_error':False,'criteria':['LR'],'category':'数据描述','reason':'表达更精确','rule':'使用准确趋势表达','condition':'根据图表数据'}],'structural_reason':[]}
r={'schema_version':'1.2','essay':{'title':'Synthetic software test','source':'虚拟测试','written_at':'2026-12-18'},'question':{'prompt':'Synthetic data, not an official IELTS task','forms':['bar'],'logic':['dynamic'],'images':[{'filename':'question.png'}],'data':[{'item':'Sports','period':str(y),'value':n,'unit':'%','status':'read','note':''} for y,n in [(1997,19),(2007,6)]],'verification':'unverified'},'analysis':{'groups':['下降组'], 'features':['19%→6%'],'overview':['下降'], 'body1':['Sports'],'body2':[],'uncertainties':[]},'original':{'id':'original','text':orig,'paragraphs':p(orig),'assessment':ass()},'checks':[],'revisions':[v(v65,6.5,'fell sharply','v65'),v(v7,7,'fell by 13 percentage points','v7')],'knowledge_points':[{'id':'k1','version_id':'v7','change_ids':['cv7'],'kind':'expression','category':'数据描述','title':'百分点','rule':'百分比差值','original_example':'decreased a lot','revised_example':'fell by 13 percentage points','condition':'百分比','caution':'勿混淆百分比'}],'band_gap':{'to_65':['精确表达'],'to_70':['准确幅度']},'review_summary':{'strengths':['数据正确'],'priorities':['精准表达'],'takeaways':['百分点']},'next_goals':['比较变化幅度']}
validate(r,json.load(open(root/'resources/schemas/schema.json')))
im=Image.new('RGB',(500,240),'white');d=ImageDraw.Draw(im);d.text((15,15),'SYNTHETIC TEST DATA',fill='black');d.rectangle((30,70,220,100),fill='green');d.rectangle((30,140,90,170),fill='green');d.text((230,70),'19%',fill='black');d.text((100,140),'6%',fill='black');b=io.BytesIO();im.save(b,format='PNG')
with zipfile.ZipFile(root/'resources/examples/demo-import.zip','w',zipfile.ZIP_DEFLATED) as z:z.writestr('review.json',json.dumps(r,ensure_ascii=False));z.writestr('question.png',b.getvalue())
(root/'resources/examples/demo-review.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
