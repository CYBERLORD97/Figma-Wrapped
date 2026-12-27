import { ImageResponse } from 'next/og';

export const alt = 'Figma Wrapped — A year in pixels. Your creative year, documented.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** A public, generic preview. It never contains a user's files or recap. */
export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{width:'100%',height:'100%',display:'flex',position:'relative',overflow:'hidden',background:'#c7b8ff',color:'#1e1e1e',fontFamily:'sans-serif'}}>
      <div style={{position:'absolute',left:54,top:42,right:54,display:'flex',alignItems:'center',justifyContent:'space-between',borderBottom:'2px solid #1e1e1e',paddingBottom:18}}>
        <div style={{display:'flex',alignItems:'center',gap:12,fontSize:23,fontWeight:700,letterSpacing:-1}}>
          <div style={{display:'flex',width:27,height:40,flexWrap:'wrap'}}>
            <div style={{width:13,height:13,background:'#f24e1e',borderRadius:'8px 0 0 8px'}}/><div style={{width:13,height:13,background:'#ff7262',borderRadius:'0 8px 8px 0'}}/>
            <div style={{width:13,height:13,background:'#a259ff',borderRadius:'8px 0 0 8px'}}/><div style={{width:13,height:13,background:'#1abcfe',borderRadius:9}}/>
            <div style={{width:13,height:13,background:'#0acf83',borderRadius:'8px 0 8px 8px'}}/>
          </div>
          <span>figmawrapped</span>
        </div>
        <span style={{fontSize:13,letterSpacing:2}}>AN INDEPENDENT CREATIVE YEARBOOK *</span>
      </div>
      <div style={{display:'flex',position:'absolute',top:144,left:62,flexDirection:'column',alignItems:'flex-start'}}>
        <div style={{display:'flex',alignItems:'center',gap:9,fontSize:13,letterSpacing:2,fontWeight:700,marginBottom:20}}><div style={{width:9,height:9,borderRadius:9,background:'#f24e1e'}}/>YOUR CREATIVE YEAR, DOCUMENTED</div>
        <div style={{display:'flex',flexDirection:'column',fontSize:112,fontWeight:900,letterSpacing:-8,lineHeight:0.94}}>
          <span>A year</span><span style={{display:'flex',gap:18}}><span>in</span><span style={{color:'#5546ff'}}>pixels.</span></span>
        </div>
        <div style={{display:'flex',flexDirection:'column',fontSize:22,lineHeight:1.45,maxWidth:520,marginTop:30}}><span>Your Figma files. Your creative story.</span><span>All wrapped up.</span></div>
      </div>
      <div style={{display:'flex',position:'absolute',width:435,height:410,top:150,right:65,border:'2px solid #1e1e1e',background:'#ffae9f',transform:'rotate(4deg)',boxShadow:'10px 10px 0 #1e1e1e',alignItems:'center',justifyContent:'center'}}>
        <div style={{position:'absolute',width:206,height:206,top:27,right:24,borderRadius:'50%',background:'#d7ff64'}}/>
        <div style={{display:'flex',width:245,height:305,flexDirection:'column',justifyContent:'space-between',background:'#fff7e8',border:'2px solid #1e1e1e',boxShadow:'7px 7px 0 #1e1e1e',padding:'20px 22px',transform:'rotate(-9deg)'}}>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:12,letterSpacing:1,fontWeight:700}}><span>YOUR YEAR</span><span>*</span></div>
          <div style={{display:'flex',flexDirection:'column',fontWeight:900,fontSize:54,lineHeight:.9,letterSpacing:-4}}><span>Made</span><span style={{color:'#5546ff'}}>to</span><span>make.</span></div>
          <div style={{display:"flex",flexDirection:"column",fontSize:10,letterSpacing:1,lineHeight:1.4}}><span>IDEAS, ITERATIONS</span><span>& EVERYTHING BETWEEN /</span></div>
        </div>
        <div style={{position:'absolute',right:12,bottom:15,width:85,height:85,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',background:'#5546ff',border:'2px solid #1e1e1e',color:'white',fontSize:50}}>*</div>
      </div>
      <div style={{position:'absolute',bottom:30,left:62,fontSize:12,letterSpacing:1.5}}>A LITTLE LOOK BACK AT YOUR WORK &nbsp; /</div>
    </div>, size,
  );
}
