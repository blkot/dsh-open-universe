// Publish only versions backed by an explicit, public, stable GitHub Release.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function stableReleases(releases) {
  return releases.filter(r => !r.draft && !r.prerelease && r.published_at &&
    /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(r.tag_name))
    .sort((a,b) => b.tag_name.localeCompare(a.tag_name,"en",{numeric:true}));
}

function publish() {
  const repo = "blkot/dsh-open-universe";
  const url = "https://github.com/" + repo;
  const run = (bin,args,input) => execFileSync(bin,args,{input,encoding:"utf8"}).trim();
  const git = (...args) => run("git",args);
  const releases = JSON.parse(run("gh",["api","--paginate","--slurp","repos/"+repo+"/releases?per_page=100"])).flat();
  const versions = stableReleases(releases).map(r=>{
    const commit = git("rev-parse","refs/tags/"+r.tag_name+"^{commit}");
    const pkg = JSON.parse(git("show",commit+":package.json"));
    if(pkg.name!=="dsh-open-universe" || "v"+pkg.version!==r.tag_name) throw Error("Manifest mismatch: "+r.tag_name);
    return {version:pkg.version,publishTimestamp:Math.floor(Date.parse(r.published_at)/1000),
      source:{type:"git",url,commit},engines:pkg.engines};
  });
  if(!versions.length) throw Error("No stable release");
  const newest = versions[0].source.commit;
  const index={format:1,title:{en:"DSH Open Universe",zh:"DSH 年度宇宙"},plugins:[{
    name:"dsh-open-universe",title:{en:"Open Universe",zh:"年度宇宙"},
    description:"DSH 年度模型偏好、Token 用量与成就卡包",homepage:url,repository:{url},versions
  }]};
  const blob=run("git",["hash-object","-w","--stdin"],JSON.stringify(index,null,2)+"\n");
  const tree=run("git",["mktree"],"100644 blob "+blob+"\tindex.json\n");
  const ref="refs/heads/index";
  const parent=git("ls-remote","--heads","origin",ref).split(/\s/)[0];
  let head=parent;
  if(parent) git("fetch","origin",ref);
  if(!parent || git("rev-parse",parent+"^{tree}")!==tree){
    head=git("commit-tree",tree,...(parent?["-p",parent]:[]),"-m","Index stable releases through v"+versions[0].version);
  }
  // A race or non-fast-forward must reject both changes.
  git("push","--atomic","origin",newest+":refs/heads/stable",head+":"+ref);
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) publish();
