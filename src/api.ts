export async function api<T>(path:string, options?:RequestInit):Promise<T> {
  const response=await fetch(path,options);
  if(!response.ok){
    const body=await response.text();let reason=`HTTP ${response.status}`;
    try{reason=(JSON.parse(body) as {error?:{message?:string}}).error?.message??reason}catch{if(body.trim())reason=body.slice(0,200)}
    throw new Error(reason);
  }
  return response.status===204?null as T:await response.json() as T;
}
export const jsonBody=(value:unknown):RequestInit=>({headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});
