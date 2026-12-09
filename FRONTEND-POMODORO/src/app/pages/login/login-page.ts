import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-login-page',
  imports: [RouterLink, FormsModule],
  templateUrl: './login-page.html',
  styleUrl: './login-page.css'
})
export class LoginPage {
  private readonly router = inject(Router);
  readonly email = signal('');
  readonly password = signal('');

  submit() {
    this.router.navigateByUrl('/inicio');
  }
}
