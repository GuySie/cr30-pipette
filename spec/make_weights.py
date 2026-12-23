import warnings;warnings.filterwarnings("ignore")
import colour,numpy as np,json
from colour import *
sh=SpectralShape(400,700,10);out={}
O={"2":"CIE 1931 2 Degree Standard Observer","10":"CIE 1964 10 Degree Standard Observer"}
for i in["D65","D50","A"]:
  for o,n in O.items():
    W=[]
    for k in range(31):
      v=np.zeros(31);v[k]=1
      W.append(np.asarray(colour.sd_to_XYZ(SpectralDistribution(v,sh.wavelengths),MSDS_CMFS[n],SDS_ILLUMINANTS[i],method="Integration"))/100)
    wp=colour.xy_to_XYZ(colour.CCS_ILLUMINANTS[n][i])
    out[i+"/"+o]={"w":np.round(np.array(W),7).tolist(),"wp":np.round(wp,6).tolist()}
json.dump(out,open("weights.json","w"),separators=(",",":"))
