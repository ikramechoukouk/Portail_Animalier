import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthResponse, RegisterRequest, UserCredentials } from './login/auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private API = 'http://127.0.0.1:8000/api/users';

  constructor(private http: HttpClient) {}

 login(data: any) {
  return this.http.post<any>(
  'http://127.0.0.1:8000/api/users/login/',
    
    data
  );
}

register(data: any) {
  return this.http.post<any>(
    'http://127.0.0.1:8000/api/users/register/',
    data
  );
}
  getToken() {
  return localStorage.getItem('access_token') || localStorage.getItem('access');
}
}