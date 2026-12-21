// Reboot the applet from its original ARM entry point and compare its
// rendered title with the one stored in the startup snapshot.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dist=path.join(__dirname,'../dist');
for(const name of ['abi','spans','arm','brew'])vm.runInThisContext(fs.readFileSync(path.join(dist,name+'.js'),'utf8'));
const bytes=require('node:zlib').gunzipSync(fs.readFileSync(path.join(dist,'game.bin'))),files=Object.create(null);
for(let pos=0;pos<bytes.length;){
 const n=bytes[pos],size=bytes.readUInt32LE(pos+1);pos+=5;
 const key=bytes.toString('utf8',pos,pos+n);pos+=n;
 files[key]=new Uint8Array(bytes.subarray(pos,pos+size));pos+=size;
}
const app=machine(files['bio3d.mod'],files);
app.boot();
for(let i=0;i<195;i++)app.tick(65);
app.key(0xe035,true);app.tick(65);app.key(0xe035,false);
for(let i=0;i<37;i++)app.tick(65);
const title=app.screen().slice(),time=app.now;
app.restore(files.title);
assert.deepEqual(title,app.screen());
assert.equal(time,app.now);
console.log('Cold boot and startup snapshot match at the title screen.');
