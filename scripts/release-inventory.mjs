import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {join,relative} from 'node:path';
import ts from 'typescript';

async function walk(path) {
  const entries=await readdir(path,{withFileTypes:true});
  return (await Promise.all(entries.map(entry=>entry.isDirectory()?walk(join(path,entry.name)):join(path,entry.name)))).flat().sort();
}
const clean=path=>path.replaceAll('\\','/');
const output=new URL('../docs/',import.meta.url);
const resolved=path=>new URL(path,output);
const stringArg=decorator=>decorator.arguments[0]?.text??'';
const decorate=value=>String.fromCharCode(96)+value+String.fromCharCode(96);
const methods=new Set(['Get','Post','Put','Patch','Delete','Options','Head','Sse']);
function decorators(node) {
  return ts.canHaveDecorators(node)?(ts.getDecorators(node)??[]).map(item=>item.expression).filter(ts.isCallExpression):[];
}
const routes=[];
for(const file of (await walk('apps/api/src')).filter(path=>/(^|[\\/])controllers?\.ts$/.test(path))) {
  const content=await readFile(file,'utf8');
  const source=ts.createSourceFile(file,content,ts.ScriptTarget.Latest,true);
  for(const declaration of source.statements.filter(ts.isClassDeclaration)) {
    const prefix=decorators(declaration).find(item=>item.expression.getText(source)==='Controller');
    if(!prefix) continue;
    for(const handler of declaration.members.filter(ts.isMethodDeclaration)) {
      const route=decorators(handler).find(item=>methods.has(item.expression.getText(source)));
      if(!route) continue;
      const endpoint='/'+[stringArg(prefix),stringArg(route)].filter(Boolean).join('/');
      const method=route.expression.getText(source).toUpperCase();
      const line=source.getLineAndCharacterOfPosition(handler.getStart(source)).line+1;
      routes.push({endpoint,method,file:clean(file),line,handler:handler.name.getText(source),controller:declaration.name?.text});
    }
  }
}
const keys=routes.map(row=>row.method+' '+row.endpoint);
if(new Set(keys).size!==keys.length) throw new Error('Controller có tuyến trùng phương thức.');
const apiRows=routes.sort((a,b)=>a.endpoint.localeCompare(b.endpoint)||a.method.localeCompare(b.method)).map(row=>
  '| '+row.method+' | '+decorate(row.endpoint)+' | '+row.controller+' · '+row.handler+
  ' | [Mã nguồn]('+('../'+row.file)+'#L'+row.line+') |');
await writeFile(resolved('FINAL_API_CATALOG.md'),[
  '# Danh mục API', '',
  routes.length+' tuyến có decorator được liệt kê từ mã NestJS. Trình duyệt dùng cùng hostname qua BFF Next.js tại /api/…. BFF chuyển tiếp các tuyến /v1/… qua loopback và giữ token trong cookie HttpOnly. /health là endpoint API nội bộ. Phương thức, quyền, mẫu và lỗi nghiệp vụ nằm trong đặc tả chi tiết. [API Specification](12_API_SPECIFICATION.md) · [Phân quyền](FINAL_PERMISSION_MATRIX.md)', '',
  '| HTTP | Tuyến NestJS | Controller và hàm | Mã |','| --- | --- | --- | --- |',...apiRows,'',
].join('\n'));

const types=new Set(['form','button','a','Link','dialog','Dialog','Drawer','table','nav','select','input','textarea','output',
  'Data','Badge','Feedback','Empty','Metric','Photo','ShoppingChat','Assistant','Inbox','NotificationList','Chart']);
const screens=(await walk('apps/web/src/app')).filter(file=>/[\\/](page|route)\.tsx?$/.test(file)).map(file=>({
  route:'/'+clean(relative('apps/web/src/app',file)).split('/').slice(0,-1).join('/'),file:clean(file),
}));
const components=[];
for(const file of (await walk('apps/web/src')).filter(file=>file.endsWith('.tsx'))) {
  const source=ts.createSourceFile(file,await readFile(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const elements=[];
  function visit(node) {
    if(ts.isJsxOpeningLikeElement(node)) {
      const tag=node.tagName.getText(source);
      if(types.has(tag)) {
        const line=source.getLineAndCharacterOfPosition(node.getStart(source)).line+1;
        const attributes={};
        for(const prop of node.attributes.properties) if(ts.isJsxAttribute(prop)&&prop.initializer&&ts.isStringLiteral(prop.initializer)) {
          const key=prop.name.getText(source);
          if(['aria-label','role','name','label','title','href','id','type'].includes(key)) attributes[key]=prop.initializer.text;
        }
        const element={tag,line};
        if(Object.keys(attributes).length) element.attributes=attributes;
        elements.push(element);
      }
    }
    ts.forEachChild(node,visit);
  }
  visit(source);
  if(elements.length) components.push({file:clean(file),elements});
}
await mkdir(resolved('ui-ux/evidence/phase-06/'),{recursive:true});
const body={source:'TypeScript JSX static inventory',routes:screens,components};
await writeFile(resolved('ui-ux/evidence/phase-06/ui-source-inventory.json'),JSON.stringify(body,null,2)+'\n');
console.log(JSON.stringify({apiRoutes:routes.length,webRoutes:screens.length,componentFiles:components.length,
  jsxControls:components.reduce((count,row)=>count+row.elements.length,0)}));
