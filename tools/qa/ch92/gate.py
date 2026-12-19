"""Strict art acceptance: all real roster members must have matching painted art.
Exit 1 intentionally if any sampled roster still includes procedural placeholders."""
import json,sys
r=json.load(open(sys.argv[1]))
bad=[{"seed":x["seed"],"catalog2":x["cat"],"gaps":x["rows"]-x["painted"],"leadership_gaps":len(x["leadersWithoutPaint"]),"meta_clips":x["metaClips"]} for x in r if x["painted"]!=x["rows"] or x["leadersWithoutPaint"] or x["metaClips"]]
print(json.dumps({"visual_coverage_gate_pass":not bad,"failed_cases":bad},indent=2))
sys.exit(bool(bad))
