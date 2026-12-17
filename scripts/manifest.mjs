// Refresh after deliberately editing or replacing a shipping asset.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {relative,join} from 'node:path';
const folder=fileURLToPath(new URL('../public/',import.meta.url));
const files=readdirSync(folder,{recursive:true,withFileTypes:true})
  .filter(file=>file.isFile()&&file.name!=='.DS_Store')
  .map(file=>relative(folder,join(file.parentPath,file.name)).replaceAll('\\','/')).sort();
const table=Object.fromEntries(files.map(file=>[file,createHash('sha256').update(readFileSync(join(folder,file))).digest('hex')]));
writeFileSync(new URL('checksums.json',import.meta.url),JSON.stringify(table,null,2)+'\n');
